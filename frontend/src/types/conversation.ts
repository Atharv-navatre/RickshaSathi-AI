import type { IncidentCompleteness } from './report';
import type { SupportedLanguageCode } from './voice';

export type TriState = 'yes' | 'no' | 'unknown';

export interface IncidentDraft {
  incidentDate: string | null;
  incidentTime: string | null;
  incidentLocation: string | null;
  incidentDescription: string | null;
  vehicleDamage: string | null;
  injuryStatus: TriState;
  otherVehicleInvolved: TriState;
  additionalNotes: string | null;
}

export type ConversationStatus =
  | 'collecting'
  | 'needs_clarification'
  | 'safety_pause'
  | 'ready_for_review';

export type SafetyStatus = 'normal' | 'possible_injury' | 'immediate_danger';

export interface CreateConversationResponse {
  sessionId: string;
  language: SupportedLanguageCode;
  greeting: string;
  conversationStatus: ConversationStatus;
  incidentDraft: IncidentDraft;
  draftRevision?: number;
  missingFields: string[];
  completeness?: IncidentCompleteness;
}

export interface SendMessageResponse {
  sessionId: string;
  messageId: string;
  assistantMessage: string;
  language: SupportedLanguageCode;
  incidentDraft: IncidentDraft;
  draftRevision?: number;
  missingFields: string[];
  completeness?: IncidentCompleteness;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  provider: string;
  latencyMs: number;
}

export interface TranscribeResponse {
  transcript: string;
  detectedLanguage: string | null;
  provider: string;
  latencyMs: number;
}

export interface SynthesizeResponse {
  audioBase64: string;
  mimeType: string;
  provider: string;
  latencyMs: number;
}

export type UnifiedControllerState =
  | 'idle'
  | 'requesting_permission'
  | 'recording'
  | 'transcribing'
  | 'reviewing_transcript'
  | 'thinking'
  | 'generating_audio'
  | 'speaking'
  | 'recoverable_error';

export type RecoveryKind =
  | 'none'
  | 'silent_mic'
  | 'stt_failed'
  | 'conversation_failed'
  | 'tts_failed'
  | 'autoplay_blocked'
  | 'session_expired';

export interface TurnLatencyMetrics {
  sttMs: number | null;
  llmMs: number | null;
  ttsMs: number | null;
  totalMs: number | null;
}
