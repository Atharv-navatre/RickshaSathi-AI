import {
  AlertTriangle,
  Lock,
  Mic,
  Play,
  PlusCircle,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { UI_STRINGS } from '../../config/i18n';
import type { useConversationController } from '../../hooks/useConversationController';
import { DevAudioDiagnostics } from './DevAudioDiagnostics';
import { IncidentDraftProgress } from './IncidentDraftProgress';
import { TextInputFallback } from './TextInputFallback';
import { TranscriptPanel } from './TranscriptPanel';

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

interface ConversationWorkspaceProps {
  ctrl: ReturnType<typeof useConversationController>;
  onReviewReport: () => void;
}

export function ConversationWorkspace({
  ctrl,
  onReviewReport,
}: ConversationWorkspaceProps) {
  const strings = UI_STRINGS[ctrl.language];
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ctrl.transcript.length > 0 && transcriptEndRef.current?.scrollIntoView) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [ctrl.transcript.length]);

  const isBusy =
    ctrl.state === 'requesting_permission' ||
    ctrl.state === 'transcribing' ||
    ctrl.state === 'thinking' ||
    ctrl.state === 'generating_audio';

  const handleStartNew = () => {
    if (
      ctrl.transcript.length > 0 &&
      !ctrl.finalizedReport &&
      typeof window.confirm === 'function'
    ) {
      if (!window.confirm(strings.confirmDiscardNew)) {
        return;
      }
    }
    void ctrl.startNewConversation();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start">
      <section
        aria-label="RickshaSathi voice conversation"
        className="space-y-5 rounded-2xl border border-[#D5DFD9] bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="status"
            aria-live="polite"
            className="flex-1 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-4 py-2.5 text-sm font-medium text-[#17382E]"
          >
            {strings.states[ctrl.state]}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => ctrl.setVoiceOutputEnabled((prev) => !prev)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#17382E] hover:bg-[#F5F7F6]"
            >
              {ctrl.voiceOutputEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
                  <span>{strings.voiceOn}</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-stone-500" aria-hidden="true" />
                  <span>{strings.muted}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStartNew}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-white px-3 py-2 text-xs font-semibold text-[#17382E] hover:bg-[#F5F7F6]"
            >
              <PlusCircle className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
              <span>{strings.newConversation}</span>
            </button>
          </div>
        </div>

        {/* Microphone Control & Measured Audio Level */}
        <div className="space-y-4 rounded-2xl border border-[#D5DFD9] bg-[#F5F7F6] p-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {ctrl.transcript.length === 0 && ctrl.state === 'idle' && (
              <button
                type="button"
                onClick={() => void ctrl.startConversation()}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#124C3D] bg-white px-4 py-2.5 text-sm font-semibold text-[#124C3D] hover:bg-[#E8EEEB]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{strings.startGuided}</span>
              </button>
            )}

            {ctrl.recorder.isRecording ? (
              <>
                <button
                  type="button"
                  onClick={ctrl.stopRecording}
                  className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-amber-700 px-6 py-3.5 text-base font-semibold text-white hover:bg-amber-800"
                >
                  <Square className="h-5 w-5 fill-current" aria-hidden="true" />
                  <span>
                    {strings.stopAndSend} ({formatDuration(ctrl.recorder.elapsedMs)} / 00:20)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={ctrl.cancelRecording}
                  className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2.5 text-sm font-semibold text-[#17382E] hover:bg-stone-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>{strings.cancel}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void ctrl.startRecording()}
                disabled={
                  !ctrl.recorder.isSupported ||
                  isBusy ||
                  ctrl.playback.isPlaying
                }
                className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-[#124C3D] px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#0E3C30] disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
                <span>
                  {ctrl.recorder.isSupported
                    ? strings.tapToSpeak
                    : strings.micUnsupported}
                </span>
              </button>
            )}
          </div>

          {ctrl.recorder.isRecording && (
            <div className="space-y-1" aria-hidden="true">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200">
                <div
                  className="h-full bg-[#397C5B] transition-all duration-75"
                  style={{ width: `${ctrl.recorder.inputLevel}%` }}
                />
              </div>
            </div>
          )}

          {ctrl.recorder.audioDevices.length > 0 && (
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-center">
              <label
                htmlFor="mic-device-select"
                className="text-xs font-medium text-stone-600"
              >
                Microphone:
              </label>
              <select
                id="mic-device-select"
                value={ctrl.recorder.selectedDeviceId}
                onChange={(e) =>
                  ctrl.recorder.setSelectedDeviceId(e.target.value)
                }
                disabled={ctrl.recorder.isRecording}
                className="rounded-lg border border-[#D5DFD9] bg-white px-3 py-1.5 text-xs text-[#17382E]"
              >
                {ctrl.recorder.audioDevices.map((device, idx) => (
                  <option key={device.deviceId || idx} value={device.deviceId}>
                    {device.label || `Microphone ${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {ctrl.playback.isBlocked && (
              <button
                type="button"
                onClick={() => void ctrl.playback.playManual()}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#124C3D] bg-white px-4 py-2 text-xs font-semibold text-[#124C3D] hover:bg-[#E8EEEB]"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{strings.playResponse}</span>
              </button>
            )}
            {ctrl.playback.isPlaying && (
              <button
                type="button"
                onClick={ctrl.playback.stop}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2 text-xs font-semibold text-[#17382E] hover:bg-stone-100"
              >
                <VolumeX className="h-4 w-4 text-amber-700" aria-hidden="true" />
                <span>{strings.stopSpeaking}</span>
              </button>
            )}
            {ctrl.playback.hasCachedAudio && !ctrl.playback.isPlaying && (
              <button
                type="button"
                onClick={() => void ctrl.playback.replay()}
                disabled={ctrl.recorder.isRecording || isBusy}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2 text-xs font-semibold text-[#17382E] hover:bg-stone-100 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{strings.replayResponse}</span>
              </button>
            )}
          </div>
        </div>

        {/* Editable Recognized Transcript Review */}
        {ctrl.state === 'reviewing_transcript' && (
          <div className="space-y-2.5 rounded-xl border border-[#397C5B] bg-[#F5F7F6] p-4">
            <label
              htmlFor="editable-stt-transcript"
              className="block text-xs font-semibold tracking-wide text-[#124C3D] uppercase"
            >
              {strings.editTranscriptLabel}
            </label>
            <textarea
              id="editable-stt-transcript"
              rows={2}
              value={ctrl.editableTranscript}
              onChange={(e) => ctrl.setEditableTranscript(e.target.value)}
              className="w-full rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-base text-[#17382E] focus:border-[#124C3D] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void ctrl.submitReviewedTranscript()}
                disabled={!ctrl.editableTranscript.trim()}
                className="min-h-11 rounded-xl bg-[#124C3D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0E3C30] disabled:bg-stone-300"
              >
                {strings.sendMessage}
              </button>
              <button
                type="button"
                onClick={() => void ctrl.startRecording()}
                className="min-h-11 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2 text-sm font-semibold text-[#17382E] hover:bg-stone-100"
              >
                {strings.reRecord}
              </button>
            </div>
          </div>
        )}

        {/* Actionable Error & Recovery Banner */}
        {ctrl.errorMessage && (
          <div
            role="alert"
            className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <span>{ctrl.errorMessage}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(ctrl.recoveryKind === 'stt_failed' ||
                ctrl.recoveryKind === 'conversation_failed') && (
                <button
                  type="button"
                  onClick={() => void ctrl.retryLastAction()}
                  className="min-h-10 rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  Retry
                </button>
              )}
              {ctrl.recoveryKind === 'tts_failed' && (
                <button
                  type="button"
                  onClick={() => void ctrl.retryLastAction()}
                  className="min-h-10 rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  Retry Audio
                </button>
              )}
              {ctrl.recoveryKind === 'silent_mic' && (
                <button
                  type="button"
                  onClick={() => void ctrl.startRecording()}
                  className="min-h-10 rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  Try Again
                </button>
              )}
              {ctrl.recoveryKind === 'session_expired' && (
                <button
                  type="button"
                  onClick={() => void ctrl.startNewConversation()}
                  className="min-h-10 rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  {strings.newConversation}
                </button>
              )}
              <button
                type="button"
                onClick={ctrl.dismissError}
                className="min-h-10 rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
          <TranscriptPanel
            interimTranscript=""
            entries={ctrl.transcript}
            onClear={handleStartNew}
          />
          <div ref={transcriptEndRef} />
        </div>

        <TextInputFallback
          language={ctrl.language}
          disabled={isBusy}
          onSubmitText={ctrl.submitTypedText}
        />

        {import.meta.env.DEV && (
          <DevAudioDiagnostics
            language={ctrl.language}
            controllerState={ctrl.state}
            inputLevel={ctrl.recorder.inputLevel}
            peakLevel={ctrl.recorder.peakLevel}
            samplesReceived={ctrl.recorder.samplesReceived}
            latencyMetrics={ctrl.latencyMetrics}
            onUploadedTranscript={(text) => {
              ctrl.setEditableTranscript(text);
            }}
          />
        )}

        <div className="rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-3.5 text-xs leading-relaxed text-stone-700">
          <div className="flex items-start gap-2">
            <Lock
              className="mt-0.5 h-4 w-4 shrink-0 text-[#124C3D]"
              aria-hidden="true"
            />
            <p>{strings.privacyNotice}</p>
          </div>
        </div>
      </section>

      <IncidentDraftProgress
        language={ctrl.language}
        draft={ctrl.incidentDraft}
        completeness={ctrl.completeness}
        conversationStatus={ctrl.conversationStatus}
        safetyStatus={ctrl.safetyStatus}
        hasSession={Boolean(ctrl.sessionId)}
        onReviewReport={onReviewReport}
      />
    </div>
  );
}
