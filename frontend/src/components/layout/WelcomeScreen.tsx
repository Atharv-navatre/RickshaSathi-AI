import { ArrowRight, FolderOpen, Lock, Mic } from 'lucide-react';
import { UI_STRINGS } from '../../config/i18n';
import type { SupportedLanguageCode } from '../../types/voice';
import { LanguageSelector } from '../voice/LanguageSelector';

interface WelcomeScreenProps {
  language: SupportedLanguageCode;
  onSelectLanguage: (lang: SupportedLanguageCode) => void;
  savedReportsCount: number;
  onStartReporting: () => void;
  onViewSavedReports: () => void;
}

export function WelcomeScreen({
  language,
  onSelectLanguage,
  savedReportsCount,
  onStartReporting,
  onViewSavedReports,
}: WelcomeScreenProps) {
  const strings = UI_STRINGS[language];

  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-[#D5DFD9] bg-white p-6 sm:p-8">
      <div className="space-y-3">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#124C3D]/10 text-[#124C3D]">
          <Mic className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-2xl font-bold leading-snug text-[#17382E] sm:text-3xl">
          {strings.welcomeTitle}
        </h2>
        <p className="text-base leading-relaxed text-stone-600">
          {strings.welcomeSubtitle}
        </p>
      </div>

      <LanguageSelector
        selectedLanguage={language}
        onSelectLanguage={onSelectLanguage}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onStartReporting}
          className="inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-[#124C3D] px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-[#0E3C30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124C3D]"
        >
          <span>{strings.startReporting}</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onViewSavedReports}
          className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-5 py-3 text-base font-semibold text-[#17382E] transition-colors hover:bg-[#E8EEEB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#124C3D]"
        >
          <FolderOpen className="h-5 w-5 text-[#124C3D]" aria-hidden="true" />
          <span>
            {strings.viewSavedReports} ({savedReportsCount})
          </span>
        </button>
      </div>

      <div className="rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-4 text-xs leading-relaxed text-stone-700">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#124C3D]" aria-hidden="true" />
          <p>{strings.privacyNotice}</p>
        </div>
      </div>
    </section>
  );
}
