import type { ConversationStatus, IncidentDraft } from './conversation';
import type { SupportedLanguageCode } from './voice';

export interface IncidentCompleteness {
  completedEssentialCount: number;
  totalEssentialCount: number;
  completedFields: string[];
  missingEssentialFields: string[];
  missingOptionalFields: string[];
  unknownFields: string[];
  isEligibleForReview: boolean;
  progressPercent: number;
}

export interface UpdateDraftResponse {
  sessionId: string;
  draftRevision: number;
  incidentDraft: IncidentDraft;
  missingFields: string[];
  completeness: IncidentCompleteness;
  conversationStatus: ConversationStatus;
}

export interface FinalizedIncidentReport {
  schemaVersion: string;
  reportId: string;
  referenceNumber: string;
  createdAt: string;
  language: SupportedLanguageCode;
  draftRevision: number;
  isRevised: boolean;
  previousReferenceNumber: string | null;
  incidentDetails: IncidentDraft;
  confirmation: {
    confirmed: true;
    confirmedAt: string;
    statement: string;
  };
  disclaimer: string;
}
