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
import { useConversationController } from '../../hooks/useConversationController';
import { DevAudioDiagnostics } from './DevAudioDiagnostics';
import { IncidentDraftProgress } from './IncidentDraftProgress';
import { LanguageSelector } from './LanguageSelector';
import { TextInputFallback } from './TextInputFallback';
import { TranscriptPanel } from './TranscriptPanel';

function formatDuration(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function ConversationWorkspace() {
  const ctrl = useConversationController();
  const isBusy =
    ctrl.state === 'requesting_permission' ||
    ctrl.state === 'transcribing' ||
    ctrl.state === 'thinking' ||
    ctrl.state === 'generating_audio';

  const statusBannerText = (() => {
    switch (ctrl.state) {
      case 'requesting_permission':
        return 'Requesting microphone access...';
      case 'recording':
        return 'Recording... Speak clearly, then tap Stop & Send.';
      case 'transcribing':
        return 'Transcribing your voice with Groq Whisper...';
      case 'reviewing_transcript':
        return 'Review or edit the recognized text below, then tap Send.';
      case 'thinking':
        return 'Understanding your message...';
      case 'generating_audio':
        return 'Preparing spoken response...';
      case 'speaking':
        return 'RickshaSathi is speaking...';
      case 'recoverable_error':
        return 'Action needed to continue.';
      default:
        return 'Tap the microphone to speak, or type your message below.';
    }
  })();

  return (
    <section
      aria-label="RickshaSathi accident assistance workspace"
      className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900 sm:text-2xl">
            तुमचा अपघात सहाय्यक · Your Accident Assistance Companion
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Describe what happened in Marathi, Hindi, or English by speaking or
            typing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => ctrl.setVoiceOutputEnabled((prev) => !prev)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          >
            {ctrl.voiceOutputEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Voice On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-stone-500" aria-hidden="true" />
                <span>Muted</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void ctrl.startNewConversation()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          >
            <PlusCircle className="h-4 w-4 text-emerald-800" aria-hidden="true" />
            <span>New Conversation</span>
          </button>
        </div>
      </div>

      <LanguageSelector
        selectedLanguage={ctrl.language}
        onSelectLanguage={ctrl.changeLanguage}
        disabled={isBusy || ctrl.state === 'recording'}
      />

      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-stone-200 bg-[#FAF8F4] px-4 py-3 text-sm font-medium text-stone-800"
      >
        {statusBannerText}
      </div>

      {/* Microphone Control & Level Meter */}
      <div className="space-y-4 rounded-2xl border border-stone-200 bg-[#FAF8F4] p-5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {ctrl.transcript.length === 0 && ctrl.state === 'idle' && (
            <button
              type="button"
              onClick={() => void ctrl.startConversation()}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-emerald-800 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Guided Conversation</span>
            </button>
          )}

          {ctrl.recorder.isRecording ? (
            <>
              <button
                type="button"
                onClick={ctrl.stopRecording}
                className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-amber-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-amber-800"
              >
                <Square className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>
                  Stop &amp; Send ({formatDuration(ctrl.recorder.elapsedMs)} / 00:20)
                </span>
              </button>
              <button
                type="button"
                onClick={ctrl.cancelRecording}
                className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cancel</span>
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
              className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-emerald-800 px-6 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
            >
              <Mic className="h-5 w-5" aria-hidden="true" />
              <span>
                {ctrl.recorder.isSupported ? 'Tap to Speak' : 'Mic Unsupported'}
              </span>
            </button>
          )}
        </div>

        {/* Live Microphone Level Meter */}
        {ctrl.recorder.isRecording && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-stone-600">
              <span>Microphone input level</span>
              <span>{ctrl.recorder.inputLevel}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full bg-emerald-700 transition-all duration-75"
                style={{ width: `${ctrl.recorder.inputLevel}%` }}
                aria-label="Live microphone input level"
              />
            </div>
          </div>
        )}

        {/* Microphone Device Selector (after permission granted) */}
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
              onChange={(e) => ctrl.recorder.setSelectedDeviceId(e.target.value)}
              disabled={ctrl.recorder.isRecording}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
            >
              {ctrl.recorder.audioDevices.map((device, idx) => (
                <option key={device.deviceId || idx} value={device.deviceId}>
                  {device.label || `Microphone ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Audio Playback Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {ctrl.playback.isBlocked && (
            <button
              type="button"
              onClick={() => void ctrl.playback.playManual()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-emerald-800 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Play Response</span>
            </button>
          )}
          {ctrl.playback.isPlaying && (
            <button
              type="button"
              onClick={ctrl.playback.stop}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
            >
              <VolumeX className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>Stop Speaking</span>
            </button>
          )}
          {ctrl.playback.hasCachedAudio && !ctrl.playback.isPlaying && (
            <button
              type="button"
              onClick={() => void ctrl.playback.replay()}
              disabled={ctrl.recorder.isRecording || isBusy}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replay Response</span>
            </button>
          )}
        </div>
      </div>

      {/* Editable Recognized Transcript Review */}
      {ctrl.state === 'reviewing_transcript' && (
        <div className="space-y-2.5 rounded-xl border border-emerald-300 bg-emerald-50/60 p-4">
          <label
            htmlFor="editable-stt-transcript"
            className="block text-xs font-semibold tracking-wide text-emerald-950 uppercase"
          >
            Recognized Speech (Edit if needed before sending)
          </label>
          <textarea
            id="editable-stt-transcript"
            rows={2}
            value={ctrl.editableTranscript}
            onChange={(e) => ctrl.setEditableTranscript(e.target.value)}
            className="w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-base text-stone-900 focus:border-emerald-700 focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void ctrl.submitReviewedTranscript()}
              disabled={!ctrl.editableTranscript.trim()}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:bg-stone-300"
            >
              Send Message
            </button>
            <button
              type="button"
              onClick={() => void ctrl.startRecording()}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100"
            >
              Re-record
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
                className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Retry
              </button>
            )}
            {ctrl.recoveryKind === 'tts_failed' && (
              <button
                type="button"
                onClick={() => void ctrl.retryLastAction()}
                className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Retry Audio
              </button>
            )}
            {ctrl.recoveryKind === 'silent_mic' && (
              <button
                type="button"
                onClick={() => void ctrl.startRecording()}
                className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Try Again
              </button>
            )}
            {ctrl.recoveryKind === 'session_expired' && (
              <button
                type="button"
                onClick={() => void ctrl.startNewConversation()}
                className="rounded-lg border border-amber-400 bg-white px-3 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Start New Conversation
              </button>
            )}
            <button
              type="button"
              onClick={ctrl.dismissError}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <TranscriptPanel
        interimTranscript=""
        entries={ctrl.transcript}
        onClear={() => void ctrl.startNewConversation()}
      />

      <IncidentDraftProgress
        draft={ctrl.incidentDraft}
        conversationStatus={ctrl.conversationStatus}
        safetyStatus={ctrl.safetyStatus}
      />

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

      <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-stone-600">
        <div className="flex items-start gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
          <p>
            <strong>Privacy Notice:</strong> Recorded audio and conversation
            text are processed by Groq. Assistant response text is sent to the
            online speech synthesis service used by Edge TTS. RickshaSathi AI
            does not permanently store raw audio. External providers process
            requests under their own policies. Please do not enter Aadhaar
            numbers, OTPs, banking credentials, or sensitive personal details.
          </p>
        </div>
      </div>
    </section>
  );
}
