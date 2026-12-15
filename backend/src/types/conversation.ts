import type { ConversationStatus, SafetyStatus } from '../schemas/conversation.js';
import type { IncidentDraft, SupportedLanguage } from '../schemas/incident.js';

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
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  processedMessageIds: Map<string, SendMessageResponse>;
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
  missingFields: string[];
}

export interface SendMessageResponse {
  sessionId: string;
  messageId: string;
  assistantMessage: string;
  language: SupportedLanguage;
  incidentDraft: IncidentDraft;
  missingFields: string[];
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  provider: string;
  latencyMs: number;
}
