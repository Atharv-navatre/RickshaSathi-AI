import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  PhoneCall,
  Save,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { UI_STRINGS } from '../../config/i18n';
import type {
  ConversationStatus,
  IncidentDraft,
  SafetyStatus,
  TriState,
} from '../../types/conversation';
import type { SupportedLanguageCode } from '../../types/voice';
import { evaluateIncidentCompleteness } from '../../utils/incidentCompleteness';

interface IncidentReviewProps {
  language: SupportedLanguageCode;
  draft: IncidentDraft;
  conversationStatus: ConversationStatus;
  safetyStatus: SafetyStatus;
  onReturnToConversation: () => void;
  onSaveEdits: (
    updated: IncidentDraft,
  ) => Promise<{ ok: boolean; error?: string }>;
  onFinalize: (options?: {
    saveLocally?: boolean;
  }) => Promise<{ error: string | null }>;
}

export function IncidentReview({
  language,
  draft,
  conversationStatus,
  safetyStatus,
  onReturnToConversation,
  onSaveEdits,
  onFinalize,
}: IncidentReviewProps) {
  const strings = UI_STRINGS[language];
  const headingRef = useRef<HTMLHeadingElement | null>(null);

  const [formDraft, setFormDraft] = useState<IncidentDraft>(draft);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [saveLocally, setSaveLocally] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setFormDraft(draft);
  }, [draft]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const completeness = evaluateIncidentCompleteness(formDraft);
  const isSafetyPaused =
    safetyStatus === 'immediate_danger' ||
    conversationStatus === 'safety_pause';

  const updateField = <K extends keyof IncidentDraft>(
    key: K,
    value: IncidentDraft[K],
  ) => {
    setFormDraft((prev) => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
    setConfirmed(false); // Invalidate confirmation whenever draft changes
    setSaveMessage(null);
    setErrorMsg(null);
  };

  const handleSaveEdits = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    setSaveMessage(null);

    const normalized: IncidentDraft = {
      ...formDraft,
      incidentDate: formDraft.incidentDate?.trim() || null,
      incidentTime: formDraft.incidentTime?.trim() || null,
      incidentLocation: formDraft.incidentLocation?.trim() || null,
      incidentDescription: formDraft.incidentDescription?.trim() || null,
      vehicleDamage: formDraft.vehicleDamage?.trim() || null,
      additionalNotes: formDraft.additionalNotes?.trim() || null,
    };

    const res = await onSaveEdits(normalized);
    setIsSaving(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Failed to save changes.');
      return;
    }

    setHasUnsavedChanges(false);
    setSaveMessage(strings.review.savedSuccess);
  };

  const handleFinalizeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSafetyPaused) {
      setErrorMsg(strings.review.safetyBlocked);
      return;
    }

    if (!completeness.isEligibleForReview) {
      setErrorMsg(strings.review.validationMissing);
      return;
    }

    if (hasUnsavedChanges) {
      setIsSaving(true);
      const saveRes = await onSaveEdits({
        ...formDraft,
        incidentDate: formDraft.incidentDate?.trim() || null,
        incidentTime: formDraft.incidentTime?.trim() || null,
        incidentLocation: formDraft.incidentLocation?.trim() || null,
        incidentDescription: formDraft.incidentDescription?.trim() || null,
        vehicleDamage: formDraft.vehicleDamage?.trim() || null,
        additionalNotes: formDraft.additionalNotes?.trim() || null,
      });
      setIsSaving(false);
      if (!saveRes.ok) {
        setErrorMsg(saveRes.error ?? 'Failed to save edits before finalizing.');
        return;
      }
      setHasUnsavedChanges(false);
    }

    if (!confirmed) {
      return;
    }

    setIsFinalizing(true);
    const finRes = await onFinalize({ saveLocally });
    setIsFinalizing(false);
    if (finRes.error) {
      setErrorMsg(finRes.error);
    }
  };

  return (
    <section
      aria-labelledby="review-heading"
      className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-[#D5DFD9] bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="review-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-xl font-bold text-[#17382E] focus:outline-none sm:text-2xl"
          >
            {strings.review.heading}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            {strings.review.subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToConversation}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-4 py-2 text-sm font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{strings.review.returnToConversation}</span>
        </button>
      </div>

      {isSafetyPaused && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-950"
        >
          <PhoneCall className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
          <div>
            <strong>{strings.progress.emergencyHeading}</strong>{' '}
            {strings.review.safetyBlocked}
          </div>
        </div>
      )}

      <form onSubmit={(e) => void handleFinalizeSubmit(e)} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="review-date"
              className="mb-1 block text-xs font-semibold text-[#17382E]"
            >
              {strings.fields.incidentDate} *
            </label>
            <input
              id="review-date"
              type="text"
              value={formDraft.incidentDate ?? ''}
              onChange={(e) => updateField('incidentDate', e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="review-time"
              className="mb-1 block text-xs font-semibold text-[#17382E]"
            >
              {strings.fields.incidentTime}
            </label>
            <input
              id="review-time"
              type="text"
              value={formDraft.incidentTime ?? ''}
              onChange={(e) => updateField('incidentTime', e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="review-location"
            className="mb-1 block text-xs font-semibold text-[#17382E]"
          >
            {strings.fields.incidentLocation} *
          </label>
          <input
            id="review-location"
            type="text"
            value={formDraft.incidentLocation ?? ''}
            onChange={(e) => updateField('incidentLocation', e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="review-description"
            className="mb-1 block text-xs font-semibold text-[#17382E]"
          >
            {strings.fields.incidentDescription} *
          </label>
          <textarea
            id="review-description"
            rows={3}
            value={formDraft.incidentDescription ?? ''}
            onChange={(e) => updateField('incidentDescription', e.target.value)}
            className="w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="review-damage"
            className="mb-1 block text-xs font-semibold text-[#17382E]"
          >
            {strings.fields.vehicleDamage} *
          </label>
          <textarea
            id="review-damage"
            rows={2}
            value={formDraft.vehicleDamage ?? ''}
            onChange={(e) => updateField('vehicleDamage', e.target.value)}
            className="w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="review-injury"
              className="mb-1 block text-xs font-semibold text-[#17382E]"
            >
              {strings.fields.injuryStatus} *
            </label>
            <select
              id="review-injury"
              value={formDraft.injuryStatus}
              onChange={(e) =>
                updateField('injuryStatus', e.target.value as TriState)
              }
              className="min-h-11 w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
            >
              <option value="no">{strings.triState.no}</option>
              <option value="yes">{strings.triState.yes}</option>
              <option value="unknown">{strings.triState.unknown}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="review-other-vehicle"
              className="mb-1 block text-xs font-semibold text-[#17382E]"
            >
              {strings.fields.otherVehicleInvolved}
            </label>
            <select
              id="review-other-vehicle"
              value={formDraft.otherVehicleInvolved}
              onChange={(e) =>
                updateField('otherVehicleInvolved', e.target.value as TriState)
              }
              className="min-h-11 w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
            >
              <option value="yes">{strings.triState.yes}</option>
              <option value="no">{strings.triState.no}</option>
              <option value="unknown">{strings.triState.unknown}</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="review-notes"
            className="mb-1 block text-xs font-semibold text-[#17382E]"
          >
            {strings.fields.additionalNotes}
          </label>
          <textarea
            id="review-notes"
            rows={2}
            value={formDraft.additionalNotes ?? ''}
            onChange={(e) => updateField('additionalNotes', e.target.value)}
            className="w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-sm text-[#17382E] focus:border-[#124C3D] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isSaving || !hasUnsavedChanges}
            onClick={() => void handleSaveEdits()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#124C3D] bg-white px-4 py-2 text-sm font-semibold text-[#124C3D] hover:bg-[#F5F7F6] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{strings.review.saveChanges}</span>
          </button>

          {saveMessage && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124C3D]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {saveMessage}
            </span>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#124C3D]"
            />
            <span className="text-sm leading-relaxed font-medium text-[#17382E]">
              {strings.review.confirmationStatement}
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 border-t border-[#D5DFD9] pt-3">
            <input
              type="checkbox"
              checked={saveLocally}
              onChange={(e) => setSaveLocally(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#124C3D]"
            />
            <span className="text-xs leading-relaxed text-stone-700">
              {strings.review.saveLocallyLabel}
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={
            !confirmed ||
            !completeness.isEligibleForReview ||
            isSafetyPaused ||
            isSaving ||
            isFinalizing
          }
          className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-[#124C3D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0E3C30] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          <FileCheck2 className="h-5 w-5" aria-hidden="true" />
          <span>
            {isFinalizing
              ? strings.review.generating
              : strings.review.generateReport}
          </span>
        </button>
      </form>
    </section>
  );
}
