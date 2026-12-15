import { Globe } from 'lucide-react';
import { LANGUAGE_CONFIGS, SUPPORTED_LANGUAGES } from '../../config/languages';
import type { SupportedLanguageCode } from '../../types/voice';

interface LanguageSelectorProps {
  selectedLanguage: SupportedLanguageCode;
  onSelectLanguage: (language: SupportedLanguageCode) => void;
  disabled?: boolean;
}

export function LanguageSelector({
  selectedLanguage,
  onSelectLanguage,
  disabled = false,
}: LanguageSelectorProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-stone-600 uppercase">
        <Globe className="h-3.5 w-3.5 text-emerald-800" aria-hidden="true" />
        <span>Select Language / भाषा निवडा / भाषा चुनें</span>
      </div>
      <div
        role="group"
        aria-label="Language selection"
        className="grid grid-cols-3 gap-2.5"
      >
        {SUPPORTED_LANGUAGES.map((code) => {
          const config = LANGUAGE_CONFIGS[code];
          const isSelected = code === selectedLanguage;
          return (
            <button
              key={code}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onSelectLanguage(code)}
              className={`min-h-12 rounded-xl border px-3 py-2.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 ${
                isSelected
                  ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
                  : 'border-stone-300 bg-white text-stone-800 hover:border-emerald-700 hover:bg-emerald-50/60'
              }`}
            >
              <span className="block text-base font-semibold leading-tight">
                {config.nativeLabel}
              </span>
              <span
                className={`mt-0.5 block text-xs ${
                  isSelected ? 'text-emerald-100' : 'text-stone-500'
                }`}
              >
                {config.englishLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
