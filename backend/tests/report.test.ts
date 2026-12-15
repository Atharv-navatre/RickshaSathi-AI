import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import type { ConversationProvider } from '../src/providers/conversationProvider.js';
import {
  createEmptyIncidentDraft,
  evaluateIncidentCompleteness,
} from '../src/schemas/incident.js';
import { FinalizedIncidentReportSchema } from '../src/schemas/report.js';
import { ConversationService } from '../src/services/conversationService.js';
import { ReportService } from '../src/services/reportService.js';
import { SessionService } from '../src/services/sessionService.js';

describe('Incident completeness engine', () => {
  it('treats negative answers as completed and distinguishes unknown fields', () => {
    const empty = createEmptyIncidentDraft();
    const emptyComp = evaluateIncidentCompleteness(empty);
    expect(emptyComp.completedEssentialCount).toBe(0);
    expect(emptyComp.totalEssentialCount).toBe(5);
    expect(emptyComp.isEligibleForReview).toBe(false);
    expect(emptyComp.unknownFields).toEqual([
      'injuryStatus',
      'otherVehicleInvolved',
    ]);

    const completeDraft = {
      incidentDate: 'परवा',
      incidentTime: null, // optional
      incidentLocation: 'सात रस्ता, सोलापूर',
      incidentDescription: 'एका गाडीने मागून धडक दिली.',
      vehicleDamage: 'मागचा भाग आणि टेललाईट खराब',
      injuryStatus: 'no' as const,
      otherVehicleInvolved: 'no' as const,
      additionalNotes: null,
    };

    const comp = evaluateIncidentCompleteness(completeDraft);
    expect(comp.completedEssentialCount).toBe(5);
    expect(comp.isEligibleForReview).toBe(true);
    expect(comp.progressPercent).toBe(100);
    expect(comp.unknownFields).toEqual([]);
  });
});

describe('Draft update and report finalization API', () => {
  function setupTestApp(safetyStatus: 'normal' | 'immediate_danger' = 'normal') {
    const sessionService = new SessionService();
    const mockProvider: ConversationProvider = {
      providerName: 'mock-groq',
      generateResponse: vi.fn().mockResolvedValue({
        providerName: 'mock-groq',
        latencyMs: 25,
        rawContent: JSON.stringify({
          assistantMessage:
            safetyStatus === 'immediate_danger'
              ? 'Call 112 immediately.'
              : 'Details noted.',
          incidentDraft: {
            incidentDate: 'परवा',
            incidentTime: 'संध्याकाळी ६ वाजता',
            incidentLocation: 'सात रस्ता, सोलापूर',
            incidentDescription: 'एका गाडीने मागून धडक दिली.',
            vehicleDamage: 'मागचा भाग आणि टेललाईट खराब',
            injuryStatus: safetyStatus === 'immediate_danger' ? 'yes' : 'no',
            otherVehicleInvolved: 'yes',
            additionalNotes: null,
          },
          missingFields: [],
          conversationStatus:
            safetyStatus === 'immediate_danger'
              ? 'safety_pause'
              : 'ready_for_review',
          safetyStatus,
        }),
      }),
    };

    const conversationService = new ConversationService(
      sessionService,
      mockProvider,
    );
    const reportService = new ReportService(sessionService);
    const app = createApp({
      sessionService,
      conversationService,
      reportService,
      disableRateLimit: true,
    });
    return { app };
  }

  it('requires explicit confirmation, validates revisions, prevents duplicates, and supports revised reports', async () => {
    const { app } = setupTestApp('normal');

    const created = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'mr-IN' });
    const sessionId = created.body.sessionId as string;

    const msgRes = await request(app)
      .post(`/api/v1/conversations/${sessionId}/messages`)
      .send({
        messageId: 'm1',
        language: 'mr-IN',
        message: 'परवा सात रस्ता सोलापूर येथे अपघात झाला.',
      });
    expect(msgRes.status).toBe(200);
    const revAfterMsg = msgRes.body.draftRevision as number;

    // Missing confirmation -> 400
    const noConfirm = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: revAfterMsg,
        confirmed: false,
        language: 'mr-IN',
      });
    expect(noConfirm.status).toBe(400);
    expect(noConfirm.body.code).toBe('confirmation_required');

    // Manual draft edit -> increments revision
    const editRes = await request(app)
      .patch(`/api/v1/conversations/${sessionId}/draft`)
      .send({
        expectedRevision: revAfterMsg,
        draft: {
          ...msgRes.body.incidentDraft,
          additionalNotes: 'पोलिस चौकी जवळ',
        },
      });
    expect(editRes.status).toBe(200);
    const revAfterEdit = editRes.body.draftRevision as number;
    expect(revAfterEdit).toBe(revAfterMsg + 1);

    // Stale revision rejected -> 409
    const staleFinalize = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: revAfterMsg,
        confirmed: true,
        language: 'mr-IN',
      });
    expect(staleFinalize.status).toBe(409);
    expect(staleFinalize.body.code).toBe('revision_conflict');

    // Valid finalization
    const fin1 = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: revAfterEdit,
        confirmed: true,
        language: 'mr-IN',
      });
    expect(fin1.status).toBe(200);
    expect(fin1.body.referenceNumber).toMatch(/^RSA-\d{8}-[A-F0-9]{8}$/);
    expect(fin1.body.isRevised).toBe(false);
    expect(() => FinalizedIncidentReportSchema.parse(fin1.body)).not.toThrow();

    // Duplicate finalization for same revision returns exact same report
    const fin2 = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: revAfterEdit,
        confirmed: true,
        language: 'mr-IN',
      });
    expect(fin2.status).toBe(200);
    expect(fin2.body.reportId).toBe(fin1.body.reportId);
    expect(fin2.body.referenceNumber).toBe(fin1.body.referenceNumber);

    // Edit again and finalize -> produces clearly marked revised report
    const edit2 = await request(app)
      .patch(`/api/v1/conversations/${sessionId}/draft`)
      .send({
        expectedRevision: revAfterEdit,
        draft: {
          ...editRes.body.incidentDraft,
          vehicleDamage: 'मागचा बंपर आणि टेललाईट खराब',
        },
      });
    const finRevised = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: edit2.body.draftRevision,
        confirmed: true,
        language: 'mr-IN',
      });
    expect(finRevised.status).toBe(200);
    expect(finRevised.body.isRevised).toBe(true);
    expect(finRevised.body.previousReferenceNumber).toBe(
      fin1.body.referenceNumber,
    );
    expect(finRevised.body.referenceNumber).not.toBe(fin1.body.referenceNumber);
  });

  it('prevents finalization during active safety_pause', async () => {
    const { app } = setupTestApp('immediate_danger');

    const created = await request(app)
      .post('/api/v1/conversations')
      .send({ language: 'mr-IN' });
    const sessionId = created.body.sessionId as string;

    const msgRes = await request(app)
      .post(`/api/v1/conversations/${sessionId}/messages`)
      .send({
        messageId: 'em-1',
        language: 'mr-IN',
        message: 'माझ्या पायाला खूप दुखापत झाली आहे आणि रक्त येत आहे.',
      });

    const finRes = await request(app)
      .post(`/api/v1/conversations/${sessionId}/finalize`)
      .send({
        expectedRevision: msgRes.body.draftRevision,
        confirmed: true,
        language: 'mr-IN',
      });

    expect(finRes.status).toBe(409);
    expect(finRes.body.code).toBe('safety_pause_active');
  });
});
