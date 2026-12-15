import { z } from 'zod';

export const SupportedLanguageSchema = z.enum(['mr-IN', 'hi-IN', 'en-IN']);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const TriStateSchema = z.enum(['yes', 'no', 'unknown']);
export type TriState = z.infer<typeof TriStateSchema>;

export const IncidentDraftSchema = z.object({
  incidentDate: z.string().trim().max(120).nullable().default(null),
  incidentTime: z.string().trim().max(120).nullable().default(null),
  incidentLocation: z.string().trim().max(240).nullable().default(null),
  incidentDescription: z.string().trim().max(1000).nullable().default(null),
  vehicleDamage: z.string().trim().max(500).nullable().default(null),
  injuryStatus: TriStateSchema.default('unknown'),
  otherVehicleInvolved: TriStateSchema.default('unknown'),
  additionalNotes: z.string().trim().max(500).nullable().default(null),
});

export type IncidentDraft = z.infer<typeof IncidentDraftSchema>;

export function createEmptyIncidentDraft(): IncidentDraft {
  return {
    incidentDate: null,
    incidentTime: null,
    incidentLocation: null,
    incidentDescription: null,
    vehicleDamage: null,
    injuryStatus: 'unknown',
    otherVehicleInvolved: 'unknown',
    additionalNotes: null,
  };
}

export const ESSENTIAL_INCIDENT_FIELDS = [
  'incidentDate',
  'incidentLocation',
  'incidentDescription',
  'vehicleDamage',
  'injuryStatus',
] as const;

export const OPTIONAL_INCIDENT_FIELDS = [
  'incidentTime',
  'otherVehicleInvolved',
  'additionalNotes',
] as const;

export const REQUIRED_INCIDENT_FIELDS = [
  ...ESSENTIAL_INCIDENT_FIELDS,
  'incidentTime',
  'otherVehicleInvolved',
] as const;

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

/**
 * Deterministic incident completeness engine shared with frontend rules.
 * Distinguishes unanswered fields from explicitly unknown tri-state fields,
 * and treats valid negative answers ('no') as completed.
 */
export function evaluateIncidentCompleteness(
  draft: IncidentDraft,
): IncidentCompleteness {
  const completedFields: string[] = [];
  const missingEssentialFields: string[] = [];
  const missingOptionalFields: string[] = [];
  const unknownFields: string[] = [];

  if (draft.incidentDate && draft.incidentDate.trim().length > 0) {
    completedFields.push('incidentDate');
  } else {
    missingEssentialFields.push('incidentDate');
  }

  if (draft.incidentLocation && draft.incidentLocation.trim().length > 0) {
    completedFields.push('incidentLocation');
  } else {
    missingEssentialFields.push('incidentLocation');
  }

  if (draft.incidentDescription && draft.incidentDescription.trim().length > 0) {
    completedFields.push('incidentDescription');
  } else {
    missingEssentialFields.push('incidentDescription');
  }

  if (draft.vehicleDamage && draft.vehicleDamage.trim().length > 0) {
    completedFields.push('vehicleDamage');
  } else {
    missingEssentialFields.push('vehicleDamage');
  }

  if (draft.injuryStatus === 'yes' || draft.injuryStatus === 'no') {
    completedFields.push('injuryStatus');
  } else {
    missingEssentialFields.push('injuryStatus');
    unknownFields.push('injuryStatus');
  }

  if (draft.incidentTime && draft.incidentTime.trim().length > 0) {
    completedFields.push('incidentTime');
  } else {
    missingOptionalFields.push('incidentTime');
  }

  if (
    draft.otherVehicleInvolved === 'yes' ||
    draft.otherVehicleInvolved === 'no'
  ) {
    completedFields.push('otherVehicleInvolved');
  } else {
    missingOptionalFields.push('otherVehicleInvolved');
    unknownFields.push('otherVehicleInvolved');
  }

  if (draft.additionalNotes && draft.additionalNotes.trim().length > 0) {
    completedFields.push('additionalNotes');
  } else {
    missingOptionalFields.push('additionalNotes');
  }

  const totalEssentialCount = ESSENTIAL_INCIDENT_FIELDS.length;
  const completedEssentialCount =
    totalEssentialCount - missingEssentialFields.length;
  const progressPercent = Math.round(
    (completedEssentialCount / totalEssentialCount) * 100,
  );

  return {
    completedEssentialCount,
    totalEssentialCount,
    completedFields,
    missingEssentialFields,
    missingOptionalFields,
    unknownFields,
    isEligibleForReview: missingEssentialFields.length === 0,
    progressPercent,
  };
}

/**
 * Derives missing required fields deterministically from validated draft state.
 */
export function computeMissingFields(draft: IncidentDraft): string[] {
  const completeness = evaluateIncidentCompleteness(draft);
  return [
    ...completeness.missingEssentialFields,
    ...completeness.missingOptionalFields.filter(
      (f) => f === 'incidentTime' || f === 'otherVehicleInvolved',
    ),
  ];
}
