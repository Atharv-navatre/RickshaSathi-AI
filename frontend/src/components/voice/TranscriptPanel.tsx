import { Trash2, MessageSquare } from 'lucide-react';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import type { TranscriptEntry } from '../../types/voice';

interface TranscriptPanelProps {
  interimTranscript: string;
  entries: readonly TranscriptEntry[];
  onClear: () => void;
}

export function TranscriptPanel({
  interimTranscript,
  entries,
  onClear,
}: TranscriptPanelProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-stone-600 uppercase">
          <MessageSquare className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
          <span>Conversation Transcript</span>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Conversation</span>
          </button>
        )}
      </div>

      {interimTranscript && (
        <div
          aria-live="polite"
          className="rounded-xl border border-dashed border-emerald-400 bg-emerald-50/50 px-4 py-2.5 text-sm text-emerald-950"
        >
          <span className="mr-2 text-xs font-semibold tracking-wide text-emerald-800 uppercase">
            Listening (interim):
          </span>
          <span>{interimTranscript}</span>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] px-4 py-6 text-center text-sm text-stone-500">
          No messages yet. Tap <strong>Start Voice Test</strong>, use the
          microphone, or type a message below.
        </div>
      ) : (
        <ul className="space-y-2.5" aria-label="Transcript messages">
          {entries.map((entry) => {
            const isUser = entry.sender === 'user';
            const langLabel = LANGUAGE_CONFIGS[entry.language].nativeLabel;
            return (
              <li
                key={entry.id}
                className={`rounded-xl border px-4 py-3 ${
                  isUser
                    ? 'ml-4 border-emerald-200 bg-emerald-50/70 text-stone-900 sm:ml-8'
                    : 'mr-4 border-stone-200 bg-white text-stone-900 sm:mr-8'
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                  <span className="font-semibold text-stone-700">
                    {entry.source === 'microphone'
                      ? 'Driver · Microphone'
                      : entry.source === 'typed'
                        ? 'Driver · Typed'
                        : 'RickshaSathi'}{' '}
                    · Selected: {langLabel} ({entry.language})
                  </span>
                  {entry.isLocalTestResponse && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                      Local voice-test response
                    </span>
                  )}
                </div>
                <p className="text-base leading-relaxed text-stone-900">
                  {entry.text}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
