import { CheckCircle2, Circle, PhoneCall } from 'lucide-react';
import type {
  ConversationStatus,
  IncidentDraft,
  SafetyStatus,
} from '../../types/conversation';

interface IncidentDraftProgressProps {
  draft: IncidentDraft;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
}

export function IncidentDraftProgress({
  draft,
  conversationStatus,
  safetyStatus,
}: IncidentDraftProgressProps) {
  const fields: Array<{ label: string; value: string | null; filled: boolean }> = [
    { label: 'Date', value: draft.incidentDate, filled: Boolean(draft.incidentDate) },
    { label: 'Time', value: draft.incidentTime, filled: Boolean(draft.incidentTime) },
    { label: 'Location', value: draft.incidentLocation, filled: Boolean(draft.incidentLocation) },
    {
      label: 'Incident',
      value: draft.incidentDescription,
      filled: Boolean(draft.incidentDescription),
    },
    { label: 'Damage', value: draft.vehicleDamage, filled: Boolean(draft.vehicleDamage) },
    {
      label: 'Injuries',
      value: draft.injuryStatus === 'unknown' ? null : draft.injuryStatus,
      filled: draft.injuryStatus !== 'unknown',
    },
    {
      label: 'Other Vehicle',
      value:
        draft.otherVehicleInvolved === 'unknown' ? null : draft.otherVehicleInvolved,
      filled: draft.otherVehicleInvolved !== 'unknown',
    },
  ];

  const completedCount = fields.filter((f) => f.filled).length;

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-[#FAF8F4] p-4">
      {safetyStatus === 'immediate_danger' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-950"
        >
          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <strong>Emergency Priority:</strong> If anyone is seriously injured or
            in danger, please call <strong>112</strong> immediately before
            continuing documentation.
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-stone-700 uppercase">
          Incident Draft Progress ({completedCount}/{fields.length})
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            conversationStatus === 'ready_for_review'
              ? 'bg-emerald-100 text-emerald-900'
              : conversationStatus === 'safety_pause'
                ? 'bg-red-100 text-red-900'
                : 'bg-stone-200 text-stone-700'
          }`}
        >
          {conversationStatus === 'ready_for_review'
            ? 'Ready for review'
            : conversationStatus === 'safety_pause'
              ? 'Safety pause'
              : 'Collecting details'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {fields.map((field) => (
          <div
            key={field.label}
            className="flex items-start gap-2 rounded-lg border border-stone-200/80 bg-white px-3 py-2 text-xs"
          >
            {field.filled ? (
              <CheckCircle2
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-300"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <span className="font-semibold text-stone-700">{field.label}: </span>
              <span className="text-stone-600">
                {field.value ?? 'Pending'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
