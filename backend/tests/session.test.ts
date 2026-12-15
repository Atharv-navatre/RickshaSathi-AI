import { describe, expect, it } from 'vitest';
import { SessionError, SessionService } from '../src/services/sessionService.js';

describe('SessionService', () => {
  it('creates unguessable UUID sessions, enforces capacity, and deletes sessions', () => {
    const service = new SessionService({ maxSessions: 2 });
    const s1 = service.createSession('mr-IN');
    const s2 = service.createSession('hi-IN');

    expect(s1.sessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(s1.sessionId).not.toBe(s2.sessionId);

    expect(() => service.createSession('en-IN')).toThrow(SessionError);
    expect(service.deleteSession(s1.sessionId)).toBe(true);
    expect(service.activeSessionCount).toBe(1);
  });

  it('expires inactive sessions after TTL', () => {
    let fakeNow = 10_000;
    const service = new SessionService({
      sessionTtlMs: 5_000,
      nowFn: () => fakeNow,
    });
    const session = service.createSession('mr-IN');

    fakeNow += 6_000;
    expect(() => service.getSession(session.sessionId)).toThrow(
      /expired due to inactivity/i,
    );
  });

  it('prevents duplicate messageId and concurrent in-flight requests', () => {
    const service = new SessionService();
    const session = service.createSession('en-IN');

    service.acquireTurnLock(session.sessionId, 'msg-1');
    expect(() =>
      service.acquireTurnLock(session.sessionId, 'msg-2'),
    ).toThrow(/already in progress/i);

    service.releaseTurnLock(session.sessionId);
    service.commitTurn(
      session.sessionId,
      'msg-1',
      {
        role: 'user',
        content: 'test',
        language: 'en-IN',
        timestamp: new Date().toISOString(),
      },
      {
        role: 'assistant',
        content: 'ok',
        language: 'en-IN',
        timestamp: new Date().toISOString(),
      },
      session.incidentDraft,
      {
        sessionId: session.sessionId,
        messageId: 'msg-1',
        assistantMessage: 'ok',
        language: 'en-IN',
        incidentDraft: session.incidentDraft,
        missingFields: [],
        conversationStatus: 'collecting',
        safetyStatus: 'normal',
        provider: 'mock',
        latencyMs: 1,
      },
    );

    expect(() =>
      service.acquireTurnLock(session.sessionId, 'msg-1'),
    ).toThrow(/Duplicate messageId/i);
  });
});
