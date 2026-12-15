import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import type { ConversationProvider } from '../src/providers/conversationProvider.js';
import { ProviderError } from '../src/providers/providerError.js';
import { ConversationService } from '../src/services/conversationService.js';
import { SessionService } from '../src/services/sessionService.js';

describe('Conversation API (/api/v1/conversations)', () => {
  it('creates a session, retains context, handles corrections, and deletes the session', async () => {
    const mockProvider: ConversationProvider = {
      providerName: 'mock-groq',
      generateResponse: vi
        .fn()
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 50,
          rawContent: JSON.stringify({
            assistantMessage: 'समजलं. तुम्हाला किंवा इतर कोणाला दुखापत झाली आहे का?',
            incidentDraft: {
              incidentDate: 'काल संध्याकाळी',
              incidentTime: null,
              incidentLocation: 'सोलापूर',
              incidentDescription: 'एका गाडीने मागून धडक दिली.',
              vehicleDamage: null,
              injuryStatus: 'unknown',
              otherVehicleInvolved: 'yes',
              additionalNotes: null,
            },
            missingFields: [],
            conversationStatus: 'collecting',
            safetyStatus: 'normal',
          }),
        })
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 45,
          rawContent: JSON.stringify({
            assistantMessage: 'ठीक आहे, अपघात परवा झाला होता असे नोंदवले आहे.',
            incidentDraft: {
              incidentDate: 'परवा',
              incidentTime: null,
              incidentLocation: 'सोलापूर',
              incidentDescription: 'एका गाडीने मागून धडक दिली.',
              vehicleDamage: null,
              injuryStatus: 'no',
              otherVehicleInvolved: 'yes',
              additionalNotes: null,
            },
            missingFields: [],
            conversationStatus: 'collecting',
            safetyStatus: 'normal',
          }),
        }),
    };

    const service = new ConversationService(new SessionService(), mockProvider);
    const app = createApp({ conversationService: service, disableRateLimit: true });

    const createRes = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'mr-IN' });

    expect(createRes.status).toBe(201);
    const { sessionId } = createRes.body;
    expect(sessionId).toBeTruthy();

    // Turn 1: initial incident
    const msg1 = await request(app)
      .post(`/api/v1/conversations/${sessionId}/messages`)
      .send({
        messageId: 'm1',
        language: 'mr-IN',
        message: 'काल संध्याकाळी सोलापूरमध्ये माझ्या रिक्षाला एका गाडीने मागून धडक दिली.',
      });

    expect(msg1.status).toBe(200);
    expect(msg1.body.incidentDraft.incidentDate).toBe('काल संध्याकाळी');
    expect(msg1.body.missingFields).toContain('vehicleDamage');

    // Duplicate messageId prevented
    const dup = await request(app)
      .post(`/api/v1/conversations/${sessionId}/messages`)
      .send({
        messageId: 'm1',
        language: 'mr-IN',
        message: 'duplicate',
      });
    expect(dup.status).toBe(409);

    // Turn 2: correction
    const msg2 = await request(app)
      .post(`/api/v1/conversations/${sessionId}/messages`)
      .send({
        messageId: 'm2',
        language: 'mr-IN',
        message: 'काल नाही, परवा अपघात झाला होता आणि कोणालाही दुखापत झाली नाही.',
      });

    expect(msg2.status).toBe(200);
    expect(msg2.body.incidentDraft.incidentDate).toBe('परवा');
    expect(msg2.body.incidentDraft.injuryStatus).toBe('no');

    // Delete session
    const delRes = await request(app).delete(
      `/api/v1/conversations/${sessionId}`,
    );
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  it('repairs malformed model output once and preserves valid draft if provider fails', async () => {
    const mockProvider: ConversationProvider = {
      providerName: 'mock-groq',
      generateResponse: vi
        .fn()
        // First turn succeeds
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 30,
          rawContent: JSON.stringify({
            assistantMessage: 'Got it. Where did this happen?',
            incidentDraft: {
              incidentDate: 'Yesterday',
              incidentTime: null,
              incidentLocation: null,
              incidentDescription: 'Car hit rickshaw from behind.',
              vehicleDamage: null,
              injuryStatus: 'unknown',
              otherVehicleInvolved: 'yes',
              additionalNotes: null,
            },
            missingFields: [],
            conversationStatus: 'collecting',
            safetyStatus: 'normal',
          }),
        })
        // Second turn fails JSON twice -> triggers 502 without corrupting draft
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 20,
          rawContent: 'not valid json',
        })
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 20,
          rawContent: 'still not valid json',
        })
        // Third turn succeeds and still has Yesterday from first turn
        .mockResolvedValueOnce({
          providerName: 'mock-groq',
          latencyMs: 25,
          rawContent: JSON.stringify({
            assistantMessage: 'Noted Solapur.',
            incidentDraft: {
              incidentDate: null,
              incidentTime: null,
              incidentLocation: 'Solapur',
              incidentDescription: null,
              vehicleDamage: null,
              injuryStatus: 'no',
              otherVehicleInvolved: 'unknown',
              additionalNotes: null,
            },
            missingFields: [],
            conversationStatus: 'collecting',
            safetyStatus: 'normal',
          }),
        }),
    };

    const sessionService = new SessionService();
    const service = new ConversationService(sessionService, mockProvider);
    const app = createApp({ conversationService: service, disableRateLimit: true });

    const { body: created } = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'en-IN' });

    await request(app)
      .post(`/api/v1/conversations/${created.sessionId}/messages`)
      .send({
        messageId: 't1',
        language: 'en-IN',
        message: 'Yesterday a car hit my rickshaw.',
      });

    const failedTurn = await request(app)
      .post(`/api/v1/conversations/${created.sessionId}/messages`)
      .send({
        messageId: 't2',
        language: 'en-IN',
        message: 'In Solapur, no injuries.',
      });

    expect(failedTurn.status).toBe(502);
    expect(failedTurn.body.code).toBe('invalid_response');

    // Retry with new messageId succeeds and preserves turn 1 draft
    const recoveredTurn = await request(app)
      .post(`/api/v1/conversations/${created.sessionId}/messages`)
      .send({
        messageId: 't3',
        language: 'en-IN',
        message: 'In Solapur, no injuries.',
      });

    expect(recoveredTurn.status).toBe(200);
    expect(recoveredTurn.body.incidentDraft.incidentDate).toBe('Yesterday');
    expect(recoveredTurn.body.incidentDraft.incidentLocation).toBe('Solapur');
  });

  it('enforces emergency safety_pause even if model returns normal', async () => {
    const mockProvider: ConversationProvider = {
      providerName: 'mock-groq',
      generateResponse: vi.fn().mockResolvedValueOnce({
        providerName: 'mock-groq',
        latencyMs: 20,
        rawContent: JSON.stringify({
          assistantMessage: 'What is the date?',
          incidentDraft: {
            incidentDate: null,
            incidentTime: null,
            incidentLocation: null,
            incidentDescription: 'Driver leg is bleeding badly.',
            vehicleDamage: null,
            injuryStatus: 'unknown',
            otherVehicleInvolved: 'unknown',
            additionalNotes: null,
          },
          missingFields: [],
          conversationStatus: 'collecting',
          safetyStatus: 'normal',
        }),
      }),
    };

    const app = createApp({
      conversationService: new ConversationService(
        new SessionService(),
        mockProvider,
      ),
      disableRateLimit: true,
    });

    const { body: created } = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'mr-IN' });

    const res = await request(app)
      .post(`/api/v1/conversations/${created.sessionId}/messages`)
      .send({
        messageId: 'em1',
        language: 'mr-IN',
        message: 'माझ्या पायाला खूप दुखापत झाली आहे आणि रक्त येत आहे.',
      });

    expect(res.status).toBe(200);
    expect(res.body.safetyStatus).toBe('immediate_danger');
    expect(res.body.conversationStatus).toBe('safety_pause');
    expect(res.body.assistantMessage).toContain('112');
  });

  it('surfaces provider timeout cleanly', async () => {
    const timeoutProvider: ConversationProvider = {
      providerName: 'mock-groq',
      generateResponse: vi
        .fn()
        .mockRejectedValue(
          new ProviderError('timeout', 504, 'AI provider request timed out.'),
        ),
    };

    const app = createApp({
      conversationService: new ConversationService(
        new SessionService(),
        timeoutProvider,
      ),
      disableRateLimit: true,
    });

    const { body: created } = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'en-IN' });

    const res = await request(app)
      .post(`/api/v1/conversations/${created.sessionId}/messages`)
      .send({
        messageId: 'to1',
        language: 'en-IN',
        message: 'Help me',
      });

    expect(res.status).toBe(504);
    expect(res.body.code).toBe('timeout');
  });
});
