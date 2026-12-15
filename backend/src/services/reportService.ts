import { randomBytes, randomUUID } from 'node:crypto';
import {
  computeMissingFields,
  evaluateIncidentCompleteness,
  type IncidentDraft,
  type SupportedLanguage,
} from '../schemas/incident.js';
import {
  FinalizedIncidentReportSchema,
  REPORT_DISCLAIMERS,
  REPORT_SCHEMA_VERSION,
  type FinalizedIncidentReport,
} from '../schemas/report.js';
import type { UpdateDraftResponse } from '../types/conversation.js';
import type { SessionService } from './sessionService.js';

const CONFIRMATION_STATEMENTS: Record<SupportedLanguage, string> = {
  'mr-IN':
    'मी हे सर्व तपशील तपासले आहेत आणि माझ्या माहितीनुसार ते अचूक असल्याची पुष्टी करतो.',
  'hi-IN':
    'मैंने इन सभी विवरणों की समीक्षा कर ली है और पुष्टि करता हूँ कि मेरी जानकारी के अनुसार ये सही हैं।',
  'en-IN':
    'I have reviewed these details and confirm that they are accurate to the best of my knowledge.',
};

export class ReportError extends Error {
  readonly code:
    | 'revision_conflict'
    | 'safety_pause_active'
    | 'incomplete_incident_draft'
    | 'confirmation_required'
    | 'session_busy';
  readonly statusCode: number;
  readonly missingEssentialFields?: string[];

  constructor(
    code: ReportError['code'],
    statusCode: number,
    message: string,
    missingEssentialFields?: string[],
  ) {
    super(message);
    this.name = 'ReportError';
    this.code = code;
    this.statusCode = statusCode;
    this.missingEssentialFields = missingEssentialFields;
  }
}

function formatKolkataDateStamp(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}${month}${day}`;
}

export function generateReportReference(now: Date = new Date()): string {
  const dateStamp = formatKolkataDateStamp(now);
  const randomSuffix = randomBytes(4).toString('hex').toUpperCase();
  return `RSA-${dateStamp}-${randomSuffix}`;
}

export class ReportService {
  constructor(private readonly sessionService: SessionService) {}

  updateDraft(params: {
    sessionId: string;
    expectedRevision: number;
    draft: IncidentDraft;
    language?: SupportedLanguage;
  }): UpdateDraftResponse {
    const session = this.sessionService.getSession(params.sessionId);

    if (session.inFlight) {
      throw new ReportError(
        'session_busy',
        409,
        'Cannot update draft while a message request is in progress.',
      );
    }

    if (params.expectedRevision !== session.draftRevision) {
      throw new ReportError(
        'revision_conflict',
        409,
        'Draft has changed since your last view. Please refresh and review the latest details.',
      );
    }

    const updatedDraft: IncidentDraft = { ...params.draft };
    session.incidentDraft = updatedDraft;
    session.draftRevision += 1;
    if (params.language) {
      session.language = params.language;
    }
    session.lastActiveAt = Date.now();

    const completeness = evaluateIncidentCompleteness(updatedDraft);
    const missingFields = computeMissingFields(updatedDraft);
    if (session.conversationStatus !== 'safety_pause') {
      session.conversationStatus = completeness.isEligibleForReview
        ? 'ready_for_review'
        : 'collecting';
    }

    return {
      sessionId: session.sessionId,
      draftRevision: session.draftRevision,
      incidentDraft: { ...session.incidentDraft },
      missingFields,
      completeness,
      conversationStatus: session.conversationStatus,
    };
  }

  finalizeReport(params: {
    sessionId: string;
    expectedRevision: number;
    language: SupportedLanguage;
  }): FinalizedIncidentReport {
    const session = this.sessionService.getSession(params.sessionId);

    if (session.inFlight) {
      throw new ReportError(
        'session_busy',
        409,
        'Cannot finalize report while a message request is in progress.',
      );
    }

    if (params.expectedRevision !== session.draftRevision) {
      throw new ReportError(
        'revision_conflict',
        409,
        'Draft was modified after your review. Please review and confirm the updated details.',
      );
    }

    if (
      session.safetyStatus === 'immediate_danger' ||
      session.conversationStatus === 'safety_pause'
    ) {
      throw new ReportError(
        'safety_pause_active',
        409,
        'Emergency safety guidance is active. Ensure everyone is safe and contact 112 if needed before finalizing.',
      );
    }

    // Idempotent: return the existing immutable snapshot for this exact revision
    const existingForRevision = session.finalizedReportsByRevision.get(
      session.draftRevision,
    );
    if (existingForRevision) {
      return existingForRevision;
    }

    const completeness = evaluateIncidentCompleteness(session.incidentDraft);
    if (!completeness.isEligibleForReview) {
      throw new ReportError(
        'incomplete_incident_draft',
        400,
        'Essential incident details are still missing before finalization.',
        completeness.missingEssentialFields,
      );
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const isRevised = session.finalizedReportsByRevision.size > 0;
    const previousReferenceNumber = session.lastFinalizedReference;

    const report = FinalizedIncidentReportSchema.parse({
      schemaVersion: REPORT_SCHEMA_VERSION,
      reportId: randomUUID(),
      referenceNumber: generateReportReference(now),
      createdAt: nowIso,
      language: params.language,
      draftRevision: session.draftRevision,
      isRevised,
      previousReferenceNumber,
      incidentDetails: { ...session.incidentDraft },
      confirmation: {
        confirmed: true,
        confirmedAt: nowIso,
        statement: CONFIRMATION_STATEMENTS[params.language],
      },
      disclaimer: REPORT_DISCLAIMERS[params.language],
    });

    session.finalizedReportsByRevision.set(session.draftRevision, report);
    session.lastFinalizedReference = report.referenceNumber;
    session.lastActiveAt = Date.now();

    return report;
  }
}
