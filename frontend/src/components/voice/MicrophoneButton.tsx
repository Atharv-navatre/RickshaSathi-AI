import { Mic, Square, Play, RotateCcw, VolumeX } from 'lucide-react';
import type { VoiceControllerState } from '../../types/voice';

interface MicrophoneButtonProps {
  state: VoiceControllerState;
  hasStarted: boolean;
  canSpeak: boolean;
  hasAssistantMessage: boolean;
  recognitionSupported: boolean;
  micDisabledReason?: boolean;
  onStartVoiceTest: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onReplayLastResponse: () => void;
}

export function MicrophoneButton({
  state,
  hasStarted,
  canSpeak,
  hasAssistantMessage,
  recognitionSupported,
  micDisabledReason = false,
  onStartVoiceTest,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  onReplayLastResponse,
}: MicrophoneButtonProps) {
  const isListening = state === 'listening';
  const isSpeaking = state === 'speaking';
  const isProcessing = state === 'processing';

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-stone-200 bg-[#FAF8F4] p-5">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {!hasStarted && (
          <button
            type="button"
            onClick={onStartVoiceTest}
            disabled={isProcessing || isSpeaking}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-emerald-800 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 shadow-xs transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Start Voice Test</span>
          </button>
        )}

        {isListening ? (
          <button
            type="button"
            onClick={onStopListening}
            className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-amber-700 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
          >
            <Square className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>Stop Listening</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartListening}
            disabled={
              !recognitionSupported ||
              isSpeaking ||
              isProcessing ||
              micDisabledReason
            }
            aria-label="Start speaking"
            className="inline-flex min-h-14 items-center gap-3 rounded-2xl bg-emerald-800 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span>{recognitionSupported ? 'Tap to Speak' : 'Mic Unavailable'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {isSpeaking && (
          <button
            type="button"
            onClick={onStopSpeaking}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100"
          >
            <VolumeX className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>Stop Speaking</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReplayLastResponse}
          disabled={!hasAssistantMessage || !canSpeak || isListening || isProcessing}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Replay Response</span>
        </button>
      </div>
    </div>
  );
}
