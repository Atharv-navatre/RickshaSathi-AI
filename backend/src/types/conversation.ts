import type { ConversationStatus, SafetyStatus } from '../schemas/conversation.js';
import type {
  IncidentCompleteness,
  IncidentDraft,
  SupportedLanguage,
} from '../schemas/incident.js';
import type { FinalizedIncidentReport } from '../schemas/report.js';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  timestamp: string;
}

export interface ConversationSession {
  sessionId: string;
  language: SupportedLanguage;
  history: ChatTurn[];
  incidentDraft: IncidentDraft;
  draftRevision: number;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  processedMessageIds: Map<string, SendMessageResponse>;
  finalizedReportsByRevision: Map<number, FinalizedIncidentReport>;
  lastFinalizedReference: string | null;
  inFlight: boolean;
  createdAt: number;
  lastActiveAt: number;
}

export interface CreateConversationResponse {
  sessionId: string;
  language: SupportedLanguage;
  greeting: string;
  conversationStatus: ConversationStatus;
  incidentDraft: IncidentDraft;
  draftRevision: number;
  missingFields: string[];
  completeness: IncidentCompleteness;
}

export interface SendMessageResponse {
  sessionId: string;
  messageId: string;
  assistantMessage: string;
  language: SupportedLanguage;
  incidentDraft: IncidentDraft;
  draftRevision: number;
  missingFields: string[];
  completeness: IncidentCompleteness;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  provider: string;
  latencyMs: number;
}

export interface UpdateDraftResponse {
  sessionId: string;
  draftRevision: number;
  incidentDraft: IncidentDraft;
  missingFields: string[];
  completeness: IncidentCompleteness;
  conversationStatus: ConversationStatus;
}
