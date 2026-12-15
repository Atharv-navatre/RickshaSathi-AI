import type { ConversationProvider } from '../providers/conversationProvider.js';
import { ProviderError } from '../providers/providerError.js';
import { INITIAL_GREETINGS } from '../prompts/system.js';
import {
  StructuredModelOutputSchema,
  type StructuredModelOutput,
} from '../schemas/conversation.js';
import {
  computeMissingFields,
  evaluateIncidentCompleteness,
  type IncidentDraft,
  type SupportedLanguage,
} from '../schemas/incident.js';
import type {
  CreateConversationResponse,
  SendMessageResponse,
} from '../types/conversation.js';
import { evaluateSafety } from './safetyService.js';
import type { SessionService } from './sessionService.js';

function parseModelJson(rawContent: string): StructuredModelOutput {
  const cleaned = rawContent
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  const parsedJson: unknown = JSON.parse(cleaned);
  return StructuredModelOutputSchema.parse(parsedJson);
}

/**
 * Merges validated model draft updates into the previous valid draft
 * without erasing previously known fields unless explicitly overwritten with a non-empty value.
 */
function mergeDrafts(
  previous: IncidentDraft,
  incoming: IncidentDraft,
): IncidentDraft {
  return {
    incidentDate: incoming.incidentDate ?? previous.incidentDate,
    incidentTime: incoming.incidentTime ?? previous.incidentTime,
    incidentLocation: incoming.incidentLocation ?? previous.incidentLocation,
    incidentDescription:
      incoming.incidentDescription ?? previous.incidentDescription,
    vehicleDamage: incoming.vehicleDamage ?? previous.vehicleDamage,
    injuryStatus:
      incoming.injuryStatus !== 'unknown'
        ? incoming.injuryStatus
        : previous.injuryStatus,
    otherVehicleInvolved:
      incoming.otherVehicleInvolved !== 'unknown'
        ? incoming.otherVehicleInvolved
        : previous.otherVehicleInvolved,
    additionalNotes: incoming.additionalNotes ?? previous.additionalNotes,
  };
}

export class ConversationService {
  constructor(
    private readonly sessionService: SessionService,
    private readonly provider: ConversationProvider,
  ) {}

  createConversation(language: SupportedLanguage): CreateConversationResponse {
    const session = this.sessionService.createSession(language);
    return {
      sessionId: session.sessionId,
      language: session.language,
      greeting: INITIAL_GREETINGS[language],
      conversationStatus: session.conversationStatus,
      incidentDraft: session.incidentDraft,
      draftRevision: session.draftRevision,
      missingFields: computeMissingFields(session.incidentDraft),
      completeness: evaluateIncidentCompleteness(session.incidentDraft),
    };
  }

  deleteConversation(sessionId: string): boolean {
    return this.sessionService.deleteSession(sessionId);
  }

  async processMessage(params: {
    sessionId: string;
    messageId: string;
    message: string;
    language: SupportedLanguage;
  }): Promise<SendMessageResponse> {
    const { sessionId, messageId, message, language } = params;
    const session = this.sessionService.acquireTurnLock(sessionId, messageId);
    const previousDraft = session.incidentDraft;

    try {
      const startedAt = Date.now();
      let modelResult = await this.provider.generateResponse({
        language,
        userMessage: message,
        history: session.history,
        currentDraft: previousDraft,
      });

      let validated: StructuredModelOutput;
      try {
        validated = parseModelJson(modelResult.rawContent);
      } catch {
        // At most one bounded repair attempt for malformed structured output
        modelResult = await this.provider.generateResponse({
          language,
          userMessage: message,
          history: session.history,
          currentDraft: previousDraft,
          repairPrompt:
            'Your previous response was not valid JSON matching the required schema. Return ONLY a valid JSON object with assistantMessage, incidentDraft, missingFields, conversationStatus, and safetyStatus.',
        });

        try {
          validated = parseModelJson(modelResult.rawContent);
        } catch {
          throw new ProviderError(
            'invalid_response',
            502,
            'AI response failed structured validation. Please try again.',
          );
        }
      }

      const safety = evaluateSafety(message, language, validated.safetyStatus);
      const mergedDraft = mergeDrafts(previousDraft, validated.incidentDraft);
      if (safety.injuryStatusOverride) {
        mergedDraft.injuryStatus = safety.injuryStatusOverride;
      }

      const completeness = evaluateIncidentCompleteness(mergedDraft);
      const missingFields = computeMissingFields(mergedDraft);
      const conversationStatus =
        safety.conversationStatusOverride ??
        (completeness.isEligibleForReview
          ? 'ready_for_review'
          : validated.conversationStatus === 'ready_for_review'
            ? 'collecting'
            : validated.conversationStatus);
      const assistantMessage =
        safety.emergencyMessageOverride ?? validated.assistantMessage;

      const totalLatencyMs = Date.now() - startedAt;
      const nowIso = new Date().toISOString();
      const nextRevision = session.draftRevision + 1;

      const response: SendMessageResponse = {
        sessionId,
        messageId,
        assistantMessage,
        language,
        incidentDraft: mergedDraft,
        draftRevision: nextRevision,
        missingFields,
        completeness,
        conversationStatus,
        safetyStatus: safety.safetyStatus,
        provider: modelResult.providerName,
        latencyMs: totalLatencyMs,
      };

      this.sessionService.commitTurn(
        sessionId,
        messageId,
        { role: 'user', content: message, language, timestamp: nowIso },
        {
          role: 'assistant',
          content: assistantMessage,
          language,
          timestamp: nowIso,
        },
        mergedDraft,
        response,
      );

      return response;
    } finally {
      this.sessionService.releaseTurnLock(sessionId);
    }
  }
}
