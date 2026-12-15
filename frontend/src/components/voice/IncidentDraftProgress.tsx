import { CheckCircle2, Circle, FileCheck2, PhoneCall } from 'lucide-react';
import { UI_STRINGS } from '../../config/i18n';
import type {
  ConversationStatus,
  IncidentDraft,
  SafetyStatus,
} from '../../types/conversation';
import type { IncidentCompleteness } from '../../types/report';
import type { SupportedLanguageCode } from '../../types/voice';

interface IncidentDraftProgressProps {
  language: SupportedLanguageCode;
  draft: IncidentDraft;
  completeness: IncidentCompleteness;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  hasSession: boolean;
  onReviewReport: () => void;
}

export function IncidentDraftProgress({
  language,
  draft,
  completeness,
  conversationStatus,
  safetyStatus,
  hasSession,
  onReviewReport,
}: IncidentDraftProgressProps) {
  const strings = UI_STRINGS[language];

  const rows: Array<{
    key: keyof IncidentDraft;
    label: string;
    value: string | null;
    filled: boolean;
    essential: boolean;
  }> = [
    {
      key: 'incidentDate',
      label: strings.fields.incidentDate,
      value: draft.incidentDate,
      filled: Boolean(draft.incidentDate?.trim()),
      essential: true,
    },
    {
      key: 'incidentLocation',
      label: strings.fields.incidentLocation,
      value: draft.incidentLocation,
      filled: Boolean(draft.incidentLocation?.trim()),
      essential: true,
    },
    {
      key: 'incidentDescription',
      label: strings.fields.incidentDescription,
      value: draft.incidentDescription,
      filled: Boolean(draft.incidentDescription?.trim()),
      essential: true,
    },
    {
      key: 'vehicleDamage',
      label: strings.fields.vehicleDamage,
      value: draft.vehicleDamage,
      filled: Boolean(draft.vehicleDamage?.trim()),
      essential: true,
    },
    {
      key: 'injuryStatus',
      label: strings.fields.injuryStatus,
      value:
        draft.injuryStatus === 'unknown'
          ? null
          : strings.triState[draft.injuryStatus],
      filled: draft.injuryStatus !== 'unknown',
      essential: true,
    },
    {
      key: 'incidentTime',
      label: strings.fields.incidentTime,
      value: draft.incidentTime,
      filled: Boolean(draft.incidentTime?.trim()),
      essential: false,
    },
    {
      key: 'otherVehicleInvolved',
      label: strings.fields.otherVehicleInvolved,
      value:
        draft.otherVehicleInvolved === 'unknown'
          ? null
          : strings.triState[draft.otherVehicleInvolved],
      filled: draft.otherVehicleInvolved !== 'unknown',
      essential: false,
    },
  ];

  const missingLabels = completeness.missingEssentialFields.map(
    (fieldKey) =>
      strings.fields[fieldKey as keyof typeof strings.fields] ?? fieldKey,
  );

  const isSafetyPaused =
    safetyStatus === 'immediate_danger' ||
    conversationStatus === 'safety_pause';

  return (
    <aside
      aria-label={strings.progress.title}
      className="space-y-4 rounded-2xl border border-[#D5DFD9] bg-white p-5"
    >
      {safetyStatus === 'immediate_danger' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-950"
        >
          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <strong>{strings.progress.emergencyHeading}</strong>{' '}
            {strings.progress.emergencyBody}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[#17382E]">
          {strings.progress.title}
        </h3>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            completeness.isEligibleForReview && !isSafetyPaused
              ? 'bg-[#124C3D]/10 text-[#124C3D]'
              : isSafetyPaused
                ? 'bg-red-100 text-red-900'
                : 'bg-[#F5F7F6] text-stone-700'
          }`}
        >
          {isSafetyPaused
            ? strings.progress.safetyPause
            : completeness.isEligibleForReview
              ? strings.progress.readyForReview
              : strings.progress.collecting}
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-stone-600">
          <span>
            {completeness.completedEssentialCount} /{' '}
            {completeness.totalEssentialCount}{' '}
            {strings.progress.essentialCompleted}
          </span>
          <span className="font-semibold text-[#124C3D]">
            {completeness.progressPercent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={completeness.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={strings.progress.title}
          className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8EEEB]"
        >
          <div
            className="h-full bg-[#124C3D] transition-all duration-200"
            style={{ width: `${completeness.progressPercent}%` }}
          />
        </div>
      </div>

      <ul className="space-y-2">
        {rows.map((row) => (
          <li
            key={row.key}
            className="flex items-start gap-2 rounded-xl border border-[#E8EEEB] bg-[#F5F7F6]/70 px-3 py-2 text-xs"
          >
            {row.filled ? (
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#124C3D]"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="mt-0.5 h-4 w-4 shrink-0 text-stone-300"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <span className="font-semibold text-[#17382E]">
                {row.label}:{' '}
              </span>
              <span className="break-words text-stone-700">
                {row.value ?? strings.pendingValue}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {!completeness.isEligibleForReview && missingLabels.length > 0 && (
        <p className="rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-3 text-xs leading-relaxed text-stone-700">
          <strong className="text-[#17382E]">
            {strings.progress.missingHelp}
          </strong>{' '}
          {missingLabels.join(', ')}
        </p>
      )}

      {hasSession && (
        <button
          type="button"
          onClick={onReviewReport}
          className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124C3D] ${
            completeness.isEligibleForReview && !isSafetyPaused
              ? 'bg-[#124C3D] text-white hover:bg-[#0E3C30]'
              : 'border border-[#D5DFD9] bg-[#F5F7F6] text-[#17382E] hover:bg-[#E8EEEB]'
          }`}
        >
          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          <span>{strings.progress.reviewReport}</span>
        </button>
      )}
    </aside>
  );
}
