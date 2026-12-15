import type { IncidentDraft, SupportedLanguage } from '../schemas/incident.js';
import type { ChatTurn } from '../types/conversation.js';

export interface ConversationGenerationRequest {
  language: SupportedLanguage;
  userMessage: string;
  history: readonly ChatTurn[];
  currentDraft: IncidentDraft;
  repairPrompt?: string;
}

export interface ConversationGenerationResult {
  rawContent: string;
  providerName: string;
  latencyMs: number;
}

export interface ConversationProvider {
  readonly providerName: string;
  generateResponse(
    request: ConversationGenerationRequest,
  ): Promise<ConversationGenerationResult>;
}
