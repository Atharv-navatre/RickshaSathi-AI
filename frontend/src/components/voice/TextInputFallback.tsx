import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { SendHorizontal } from 'lucide-react';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import type { SupportedLanguageCode } from '../../types/voice';

interface TextInputFallbackProps {
  language: SupportedLanguageCode;
  disabled?: boolean;
  onSubmitText: (text: string) => Promise<boolean> | boolean;
}

export function TextInputFallback({
  language,
  disabled = false,
  onSubmitText,
}: TextInputFallbackProps) {
  const [text, setText] = useState('');
  const config = LANGUAGE_CONFIGS[language];

  const submitCurrentText = async () => {
    if (!text.trim() || disabled) {
      return;
    }
    const pendingText = text;
    const accepted = await onSubmitText(pendingText);
    if (accepted) {
      setText('');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitCurrentText();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitCurrentText();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label
        htmlFor="voice-text-fallback"
        className="block text-xs font-semibold tracking-wide text-stone-600 uppercase"
      >
        Type Your Message (Enter to Send · Shift+Enter for New Line)
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <textarea
          id="voice-text-fallback"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={config.textPlaceholder}
          disabled={disabled}
          className="min-h-14 flex-1 resize-y rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-base text-stone-900 placeholder:text-stone-400 focus:border-emerald-700 focus:outline-none disabled:bg-stone-100"
        />
        <button
          type="submit"
          disabled={disabled || text.trim().length === 0}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          <SendHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>{config.sendLabel}</span>
        </button>
      </div>
    </form>
  );
}
