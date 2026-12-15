import { randomUUID } from 'node:crypto';
import {
  createEmptyIncidentDraft,
  type IncidentDraft,
  type SupportedLanguage,
} from '../schemas/incident.js';
import type {
  ChatTurn,
  ConversationSession,
  SendMessageResponse,
} from '../types/conversation.js';

export interface SessionServiceOptions {
  maxSessions?: number;
  sessionTtlMs?: number;
  maxHistoryTurns?: number;
}

const DEFAULT_MAX_SESSIONS = 100;
const DEFAULT_SESSION_TTL_MS = 30 * 60 * 1000;
const DEFAULT_MAX_HISTORY_TURNS = 24;

export class SessionError extends Error {
  readonly code:
    | 'session_not_found'
    | 'session_expired'
    | 'session_capacity'
    | 'session_busy'
    | 'duplicate_message'
    | 'max_turns_reached';
  readonly statusCode: number;

  constructor(
    code: SessionError['code'],
    statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'SessionError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class SessionService {
  private readonly sessions = new Map<string, ConversationSession>();
  private readonly maxSessions: number;
  private readonly sessionTtlMs: number;
  private readonly maxHistoryTurns: number;
  private readonly nowFn: () => number;

  constructor(options?: SessionServiceOptions & { nowFn?: () => number }) {
    this.maxSessions = options?.maxSessions ?? DEFAULT_MAX_SESSIONS;
    this.sessionTtlMs = options?.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS;
    this.maxHistoryTurns =
      options?.maxHistoryTurns ?? DEFAULT_MAX_HISTORY_TURNS;
    this.nowFn = options?.nowFn ?? (() => Date.now());
  }

  cleanupExpired(): number {
    const now = this.nowFn();
    let removed = 0;
    for (const [id, session] of this.sessions.entries()) {
      if (now - session.lastActiveAt > this.sessionTtlMs) {
        this.sessions.delete(id);
        removed += 1;
      }
    }
    return removed;
  }

  createSession(language: SupportedLanguage): ConversationSession {
    this.cleanupExpired();
    if (this.sessions.size >= this.maxSessions) {
      throw new SessionError(
        'session_capacity',
        503,
        'Server session capacity reached. Please try again later.',
      );
    }

    const now = this.nowFn();
    const sessionId = randomUUID();
    const session: ConversationSession = {
      sessionId,
      language,
      history: [],
      incidentDraft: createEmptyIncidentDraft(),
      draftRevision: 1,
      conversationStatus: 'collecting',
      safetyStatus: 'normal',
      processedMessageIds: new Map(),
      finalizedReportsByRevision: new Map(),
      lastFinalizedReference: null,
      inFlight: false,
      createdAt: now,
      lastActiveAt: now,
    };
    this.sessions.set(sessionId, session);
    return session;
  }

  getSession(sessionId: string): ConversationSession {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new SessionError(
        'session_not_found',
        404,
        'Conversation session not found.',
      );
    }

    const now = this.nowFn();
    if (now - session.lastActiveAt > this.sessionTtlMs) {
      this.sessions.delete(sessionId);
      throw new SessionError(
        'session_expired',
        410,
        'Conversation session expired due to inactivity.',
      );
    }

    return session;
  }

  acquireTurnLock(sessionId: string, messageId: string): ConversationSession {
    const session = this.getSession(sessionId);

    if (session.processedMessageIds.has(messageId)) {
      throw new SessionError(
        'duplicate_message',
        409,
        'Duplicate messageId detected for this session.',
      );
    }

    if (session.inFlight) {
      throw new SessionError(
        'session_busy',
        409,
        'Another request is already in progress for this session.',
      );
    }

    if (session.history.length >= this.maxHistoryTurns * 2) {
      throw new SessionError(
        'max_turns_reached',
        400,
        'Maximum conversation turns reached for this session. Please start a new conversation.',
      );
    }

    session.inFlight = true;
    session.lastActiveAt = this.nowFn();
    return session;
  }

  releaseTurnLock(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.inFlight = false;
    }
  }

  commitTurn(
    sessionId: string,
    messageId: string,
    userTurn: ChatTurn,
    assistantTurn: ChatTurn,
    nextDraft: IncidentDraft,
    response: SendMessageResponse,
  ): void {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }

    session.language = response.language;
    session.incidentDraft = nextDraft;
    session.draftRevision = response.draftRevision;
    session.conversationStatus = response.conversationStatus;
    session.safetyStatus = response.safetyStatus;
    session.history.push(userTurn, assistantTurn);
    session.processedMessageIds.set(messageId, response);
    session.lastActiveAt = this.nowFn();
    session.inFlight = false;
  }

  deleteSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  get activeSessionCount(): number {
    this.cleanupExpired();
    return this.sessions.size;
  }
}
