import { Activity, ChevronDown, ChevronRight, Mic, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { SUPPORTED_LANGUAGES } from '../../config/languages';
import type { UseMicDiagnosticsResult } from '../../hooks/useMicDiagnostics';
import { matchVoiceForLanguage, type SynthesisDiagnosticEvent } from '../../hooks/useSpeechSynthesis';
import type {
  SpeechDiagnosticEvent,
  SpeechRecognitionLifecyclePhase,
} from '../../types/speech';
import type { SupportedLanguageCode } from '../../types/voice';

interface VoiceDiagnosticsPanelProps {
  language: SupportedLanguageCode;
  recognitionPhase: SpeechRecognitionLifecyclePhase;
  isRecognitionActive: boolean;
  diagnosticEvents: readonly SpeechDiagnosticEvent[];
  onClearDiagnostics: () => void;
  micDiagnostics: UseMicDiagnosticsResult;
  synthesisSupported: boolean;
  synthesisVoices: readonly SpeechSynthesisVoice[];
  lastSynthesisEvent: SynthesisDiagnosticEvent | null;
  onTestSelectedVoice: () => void;
}

export function VoiceDiagnosticsPanel({
  language,
  recognitionPhase,
  isRecognitionActive,
  diagnosticEvents,
  onClearDiagnostics,
  micDiagnostics,
  synthesisSupported,
  synthesisVoices,
  lastSynthesisEvent,
  onTestSelectedVoice,
}: VoiceDiagnosticsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-xl border border-stone-300 bg-stone-50 text-xs text-stone-800">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-stone-800 hover:bg-stone-100"
      >
        <span className="inline-flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-800" aria-hidden="true" />
          <span>Dev Voice Diagnostics (STT / Mic / TTS)</span>
        </span>
        {isOpen ? (
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-4 border-t border-stone-200 p-4">
          {/* Microphone Diagnostics */}
          <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-stone-900">
                <Mic className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                Microphone Hardware Check (getUserMedia + Web Audio)
              </span>
              {micDiagnostics.isTesting ? (
                <button
                  type="button"
                  onClick={micDiagnostics.stopDiagnosticTest}
                  className="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Stop Mic Test
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!micDiagnostics.isApiAvailable || isRecognitionActive}
                  onClick={() => void micDiagnostics.startDiagnosticTest()}
                  className="rounded-md border border-emerald-800 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Test Microphone
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div>
                <span className="text-stone-500">API:</span>{' '}
                <strong>{micDiagnostics.isApiAvailable ? 'Available' : 'Unavailable'}</strong>
              </div>
              <div>
                <span className="text-stone-500">Stream:</span>{' '}
                <strong>{micDiagnostics.streamOpened ? 'Opened' : 'Closed'}</strong>
              </div>
              <div>
                <span className="text-stone-500">Audio Activity:</span>{' '}
                <strong>
                  {micDiagnostics.audioActivityDetected ? 'Detected' : 'None yet'}
                </strong>
              </div>
              <div>
                <span className="text-stone-500">Peak Level:</span>{' '}
                <strong>{micDiagnostics.peakLevel}%</strong>
              </div>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full bg-emerald-700 transition-all duration-75"
                style={{ width: `${micDiagnostics.currentLevel}%` }}
                aria-label="Microphone input level"
              />
            </div>

            {micDiagnostics.errorMessage && (
              <p className="text-[11px] font-medium text-amber-800">
                {micDiagnostics.errorMessage}
              </p>
            )}
          </div>

          {/* Speech Recognition Lifecycle Events */}
          <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-stone-900">
                SpeechRecognition Lifecycle: <code>{recognitionPhase}</code>
              </span>
              {diagnosticEvents.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDiagnostics}
                  className="rounded-md border border-stone-300 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                >
                  Clear Log
                </button>
              )}
            </div>
            {diagnosticEvents.length === 0 ? (
              <p className="text-[11px] text-stone-500">
                No recognition events recorded yet.
              </p>
            ) : (
              <ul className="max-h-36 space-y-1 overflow-y-auto font-mono text-[11px] text-stone-700">
                {diagnosticEvents.map((ev) => (
                  <li key={ev.id}>
                    [{ev.timestamp.slice(11, 23)}] s#{ev.sessionId} ({ev.language}){' '}
                    <strong>{ev.eventName}</strong>
                    {ev.errorCode ? ` error=${ev.errorCode}` : ''}
                    {typeof ev.isFinal === 'boolean'
                      ? ` final=${String(ev.isFinal)} count=${ev.resultCount ?? 0}`
                      : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Speech Synthesis Voice Inventory */}
          <div className="space-y-2 rounded-lg border border-stone-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-stone-900">
                <Volume2 className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
                SpeechSynthesis Voices ({synthesisVoices.length} loaded)
              </span>
              <button
                type="button"
                disabled={!synthesisSupported || isRecognitionActive}
                onClick={onTestSelectedVoice}
                className="rounded-md border border-emerald-800 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Test Voice ({language})
              </button>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              {SUPPORTED_LANGUAGES.map((code) => {
                const match = matchVoiceForLanguage(synthesisVoices, code);
                return (
                  <span
                    key={code}
                    className={`rounded-md border px-2 py-0.5 ${
                      match.matchType === 'none'
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    {code}:{' '}
                    {match.voice
                      ? `${match.voice.name} (${match.matchType})`
                      : 'Unavailable'}
                  </span>
                );
              })}
            </div>

            {lastSynthesisEvent && (
              <p className="font-mono text-[11px] text-stone-600">
                Last TTS event: {lastSynthesisEvent.eventName} ({lastSynthesisEvent.language},{' '}
                {lastSynthesisEvent.voiceName ?? 'none'}) at{' '}
                {lastSynthesisEvent.timestamp.slice(11, 23)}
              </p>
            )}

            {synthesisVoices.length > 0 && (
              <details className="text-[11px] text-stone-600">
                <summary className="cursor-pointer font-medium text-stone-700">
                  Show all browser voices ({synthesisVoices.length})
                </summary>
                <ul className="mt-1.5 max-h-32 space-y-0.5 overflow-y-auto font-mono">
                  {synthesisVoices.map((v, idx) => (
                    <li key={`${v.voiceURI}-${idx}`}>
                      {v.name} — {v.lang} ({v.localService ? 'local' : 'remote'}
                      {v.default ? ', default' : ''})
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
