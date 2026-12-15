import { FolderOpen } from 'lucide-react';
import { UI_STRINGS } from '../../config/i18n';
import { LANGUAGE_CONFIGS, SUPPORTED_LANGUAGES } from '../../config/languages';
import type { BackendHealthStatus } from '../../types/health';
import type { SupportedLanguageCode } from '../../types/voice';
import { BackendStatusBadge } from '../BackendStatusBadge';

interface AppHeaderProps {
  language: SupportedLanguageCode;
  onSelectLanguage: (lang: SupportedLanguageCode) => void;
  languageDisabled?: boolean;
  health: BackendHealthStatus;
  onRetryHealth: () => void;
  savedReportsCount: number;
  onOpenHistory: () => void;
  onGoHome: () => void;
}

export function AppHeader({
  language,
  onSelectLanguage,
  languageDisabled = false,
  health,
  onRetryHealth,
  savedReportsCount,
  onOpenHistory,
  onGoHome,
}: AppHeaderProps) {
  const strings = UI_STRINGS[language];

  return (
    <header
      data-print-hidden="true"
      className="border-b border-[#D5DFD9] bg-white"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124C3D]"
          >
            <img
              src="/favicon.svg"
              alt="RickshaSathi AI"
              className="h-10 w-10 shrink-0 rounded-xl"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#124C3D] sm:text-2xl">
                RickshaSathi AI
              </h1>
              <p className="text-xs font-medium text-[#397C5B] sm:text-sm">
                {strings.tagline}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-3 py-2 text-xs font-semibold text-[#17382E] hover:bg-[#E8EEEB] lg:hidden"
          >
            <FolderOpen className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
            <span>{savedReportsCount}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <BackendStatusBadge health={health} onRetry={onRetryHealth} />

          <div
            role="group"
            aria-label="Language selection"
            className="inline-flex rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-1"
          >
            {SUPPORTED_LANGUAGES.map((code) => {
              const cfg = LANGUAGE_CONFIGS[code];
              const active = code === language;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={languageDisabled}
                  aria-pressed={active}
                  onClick={() => onSelectLanguage(code)}
                  className={`min-h-9 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#124C3D] disabled:opacity-50 ${
                    active
                      ? 'bg-[#124C3D] text-white'
                      : 'text-[#17382E] hover:bg-white'
                  }`}
                >
                  {cfg.nativeLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenHistory}
            className="hidden min-h-11 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-white px-3.5 py-2 text-xs font-semibold text-[#17382E] hover:bg-[#F5F7F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124C3D] lg:inline-flex"
          >
            <FolderOpen className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
            <span>
              {strings.savedReportsButton} ({savedReportsCount})
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
