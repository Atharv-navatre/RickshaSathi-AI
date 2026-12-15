import { AlertTriangle, Volume2, Mic, Loader2, Info } from 'lucide-react';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import type {
  SpeechRecognitionCapability,
  SpeechRecognitionLifecyclePhase,
} from '../../types/speech';
import type {
  SupportedLanguageCode,
  VoiceControllerState,
  VoiceMatchResult,
} from '../../types/voice';

interface VoiceStatusProps {
  language: SupportedLanguageCode;
  state: VoiceControllerState;
  recognitionPhase?: SpeechRecognitionLifecyclePhase;
  errorMessage: string | null;
  synthesisNotice: string | null;
  recognitionCapability: SpeechRecognitionCapability;
  synthesisSupported: boolean;
  voiceMatch: VoiceMatchResult;
  onDismissError: () => void;
}

export function VoiceStatus({
  language,
  state,
  recognitionPhase = 'idle',
  errorMessage,
  synthesisNotice,
  recognitionCapability,
  synthesisSupported,
  voiceMatch,
  onDismissError,
}: VoiceStatusProps) {
  const config = LANGUAGE_CONFIGS[language];
  const statusText =
    state === 'listening' && recognitionPhase === 'starting'
      ? config.statuses.startingMic
      : config.statuses[state];

  const badgeStyle =
    state === 'listening'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
      : state === 'speaking'
        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
        : state === 'processing'
          ? 'border-stone-300 bg-stone-100 text-stone-800'
          : state === 'error'
            ? 'border-amber-300 bg-amber-50 text-amber-950'
            : 'border-stone-200 bg-[#FAF8F4] text-stone-700';

  const voiceCapabilityLabel = !synthesisSupported
    ? 'TTS: Unavailable'
    : voiceMatch.matchType === 'exact' && voiceMatch.voice
      ? `TTS voice: ${voiceMatch.voice.name} (${voiceMatch.voice.lang})`
      : voiceMatch.matchType === 'base' && voiceMatch.voice
        ? `TTS base match: ${voiceMatch.voice.name} (${voiceMatch.voice.lang})`
        : `TTS voice: No ${language} voice found`;

  const sttCapabilityLabel = !recognitionCapability.isSecureContext
    ? 'STT: Requires HTTPS or localhost'
    : recognitionCapability.isSupported
      ? `STT API: ${recognitionCapability.apiName} (language support unverified until tested)`
      : 'STT API: Unsupported in this browser';

  return (
    <div className="space-y-2.5">
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${badgeStyle}`}
      >
        {state === 'listening' && (
          <Mic className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        )}
        {state === 'speaking' && (
          <Volume2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        )}
        {state === 'processing' && (
          <Loader2
            className="h-4 w-4 shrink-0 animate-spin text-stone-700"
            aria-hidden="true"
          />
        )}
        {state === 'error' && (
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
        )}
        {state === 'idle' && (
          <Info className="h-4 w-4 shrink-0 text-stone-500" aria-hidden="true" />
        )}
        <span>{statusText}</span>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            className="shrink-0 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {synthesisNotice && !errorMessage && (
        <div
          role="status"
          className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs text-stone-700"
        >
          {synthesisNotice}
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-xs text-stone-600">
        <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1">
          {sttCapabilityLabel}
        </span>
        <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1">
          {voiceCapabilityLabel}
        </span>
      </div>
    </div>
  );
}
