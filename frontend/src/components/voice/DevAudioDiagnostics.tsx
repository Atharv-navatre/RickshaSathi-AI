import { Activity, ChevronDown, ChevronRight, Upload } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { transcribeAudio } from '../../services/apiClient';
import type { TurnLatencyMetrics, UnifiedControllerState } from '../../types/conversation';
import type { SupportedLanguageCode } from '../../types/voice';

interface DevAudioDiagnosticsProps {
  language: SupportedLanguageCode;
  controllerState: UnifiedControllerState;
  inputLevel: number;
  peakLevel: number;
  samplesReceived: boolean;
  latencyMetrics: TurnLatencyMetrics;
  onUploadedTranscript: (transcript: string) => void;
}

export function DevAudioDiagnostics({
  language,
  controllerState,
  inputLevel,
  peakLevel,
  samplesReceived,
  latencyMetrics,
  onUploadedTranscript,
}: DevAudioDiagnosticsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setUploadStatus('Uploading sample audio to Groq Whisper STT...');
    try {
      const res = await transcribeAudio(file, language);
      setUploadStatus(
        `Uploaded file STT succeeded (${res.latencyMs} ms, detected: ${res.detectedLanguage ?? 'unknown'}).`,
      );
      if (res.transcript) {
        onUploadedTranscript(res.transcript);
      }
    } catch (err) {
      setUploadStatus(
        err instanceof Error ? err.message : 'Uploaded audio STT failed.',
      );
    }
  };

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
          <span>Dev Diagnostics (Mic Signal, Latency & Audio File STT Test)</span>
        </span>
        {isOpen ? (
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div className="space-y-3 border-t border-stone-200 p-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-stone-200 bg-white p-2">
              <span className="block text-stone-500">Controller State</span>
              <strong>{controllerState}</strong>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-2">
              <span className="block text-stone-500">Samples / Peak</span>
              <strong>
                {samplesReceived ? 'Yes' : 'No'} · {peakLevel}% (now {inputLevel}%)
              </strong>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-2">
              <span className="block text-stone-500">STT / LLM Latency</span>
              <strong>
                {latencyMetrics.sttMs ?? '—'} ms / {latencyMetrics.llmMs ?? '—'} ms
              </strong>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white p-2">
              <span className="block text-stone-500">TTS / Total</span>
              <strong>
                {latencyMetrics.ttsMs ?? '—'} ms / {latencyMetrics.totalMs ?? '—'} ms
              </strong>
            </div>
          </div>

          <div className="rounded-lg border border-stone-200 bg-white p-3">
            <p className="mb-2 font-semibold text-stone-800">
              Uploaded Audio File STT Test (Separate from Live Microphone)
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-800 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload Audio File ({language})</span>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => void handleFileUpload(e)}
                className="sr-only"
              />
            </label>
            {uploadStatus && (
              <p className="mt-2 text-[11px] text-stone-700">{uploadStatus}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
