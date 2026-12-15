import type { IncidentDraft } from '../types/conversation';
import type { IncidentCompleteness } from '../types/report';

export const ESSENTIAL_INCIDENT_FIELDS = [
  'incidentDate',
  'incidentLocation',
  'incidentDescription',
  'vehicleDamage',
  'injuryStatus',
] as const;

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
