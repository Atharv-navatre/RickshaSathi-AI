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

export const REQUIRED_INCIDENT_FIELDS = [
  'incidentDate',
  'incidentTime',
  'incidentLocation',
  'incidentDescription',
  'vehicleDamage',
  'injuryStatus',
  'otherVehicleInvolved',
] as const;

/**
 * Derives missing required fields deterministically from validated draft state.
 */
export function computeMissingFields(draft: IncidentDraft): string[] {
  const missing: string[] = [];
  if (!draft.incidentDate) missing.push('incidentDate');
  if (!draft.incidentTime) missing.push('incidentTime');
  if (!draft.incidentLocation) missing.push('incidentLocation');
  if (!draft.incidentDescription) missing.push('incidentDescription');
  if (!draft.vehicleDamage) missing.push('vehicleDamage');
  if (draft.injuryStatus === 'unknown') missing.push('injuryStatus');
  if (draft.otherVehicleInvolved === 'unknown') {
    missing.push('otherVehicleInvolved');
  }
  return missing;
}
