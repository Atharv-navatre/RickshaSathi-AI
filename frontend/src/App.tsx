import { ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AppHeader } from './components/layout/AppHeader';
import { WelcomeScreen } from './components/layout/WelcomeScreen';
import { IncidentReview } from './components/report/IncidentReview';
import { ReportHistory } from './components/report/ReportHistory';
import { ReportSuccess } from './components/report/ReportSuccess';
import { ConversationWorkspace } from './components/voice/ConversationWorkspace';
import { UI_STRINGS } from './config/i18n';
import { useConversationController } from './hooks/useConversationController';
import { fetchBackendHealth } from './services/health';
import {
  clearSavedReports,
  deleteSavedReport,
  loadSavedReports,
} from './services/reportStorage';
import type { BackendHealthStatus } from './types/health';
import type { FinalizedIncidentReport } from './types/report';

type AppView = 'welcome' | 'conversation' | 'review' | 'success' | 'history';

export function App() {
  const ctrl = useConversationController('mr-IN');
  const strings = UI_STRINGS[ctrl.language];

  const [view, setView] = useState<AppView>('welcome');
  const [savedReports, setSavedReports] = useState<FinalizedIncidentReport[]>(
    () => loadSavedReports().reports,
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(
    () => loadSavedReports().error,
  );
  const [health, setHealth] = useState<BackendHealthStatus>({
    state: 'loading',
    serviceName: null,
    errorMessage: null,
  });

  const refreshSavedReports = useCallback(() => {
    const loaded = loadSavedReports();
    setSavedReports(loaded.reports);
    setStorageWarning(loaded.error);
  }, []);

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setHealth({
      state: 'loading',
      serviceName: null,
      errorMessage: null,
    });

    try {
      const data = await fetchBackendHealth(signal);
      if (!signal?.aborted) {
        setHealth({
          state: 'connected',
          serviceName: data.service,
          errorMessage: null,
        });
      }
    } catch (error) {
      if (signal?.aborted) {
        return;
      }
      const message =
        error instanceof Error ? error.message : 'Unable to reach API';
      setHealth({
        state: 'unavailable',
        serviceName: null,
        errorMessage: message,
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const handleStartNewIncident = () => {
    if (
      ctrl.transcript.length > 0 &&
      !ctrl.finalizedReport &&
      typeof window.confirm === 'function'
    ) {
      if (!window.confirm(strings.confirmDiscardNew)) {
        return;
      }
    }
    void ctrl.startNewConversation();
    setView('conversation');
  };

  return (
    <div lang={ctrl.language} className="min-h-screen bg-[#F5F7F6] text-[#17382E]">
      <AppHeader
        language={ctrl.language}
        onSelectLanguage={ctrl.changeLanguage}
        languageDisabled={
          ctrl.state === 'recording' ||
          ctrl.state === 'transcribing' ||
          ctrl.state === 'thinking'
        }
        health={health}
        onRetryHealth={() => void checkHealth()}
        savedReportsCount={savedReports.length}
        onOpenHistory={() => {
          refreshSavedReports();
          setView('history');
        }}
        onGoHome={() => setView('welcome')}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {view === 'welcome' && (
          <WelcomeScreen
            language={ctrl.language}
            onSelectLanguage={ctrl.changeLanguage}
            savedReportsCount={savedReports.length}
            onStartReporting={() => setView('conversation')}
            onViewSavedReports={() => {
              refreshSavedReports();
              setView('history');
            }}
          />
        )}

        {view === 'conversation' && (
          <ConversationWorkspace
            ctrl={ctrl}
            onReviewReport={() => setView('review')}
          />
        )}

        {view === 'review' && (
          <IncidentReview
            language={ctrl.language}
            draft={ctrl.incidentDraft}
            conversationStatus={ctrl.conversationStatus}
            safetyStatus={ctrl.safetyStatus}
            onReturnToConversation={() => setView('conversation')}
            onSaveEdits={ctrl.saveDraftEdits}
            onFinalize={async (opts) => {
              const res = await ctrl.finalizeReport(opts);
              if (res.report) {
                refreshSavedReports();
                if (res.storageWarning) {
                  setStorageWarning(res.storageWarning);
                }
                setView('success');
              }
              return { error: res.error };
            }}
          />
        )}

        {view === 'success' && ctrl.finalizedReport && (
          <ReportSuccess
            report={ctrl.finalizedReport}
            storageWarning={storageWarning}
            onStartNewIncident={handleStartNewIncident}
            onOpenSavedReports={() => {
              refreshSavedReports();
              setView('history');
            }}
          />
        )}

        {view === 'history' && (
          <ReportHistory
            language={ctrl.language}
            reports={savedReports}
            storageError={storageWarning}
            onBack={() =>
              setView(ctrl.sessionId ? 'conversation' : 'welcome')
            }
            onDeleteReport={(id) => {
              const res = deleteSavedReport(id);
              setSavedReports(res.reports);
              setStorageWarning(res.error);
            }}
            onClearAll={() => {
              const res = clearSavedReports();
              setSavedReports(res.reports);
              setStorageWarning(res.error);
            }}
          />
        )}

        <div
          data-print-hidden="true"
          className="rounded-xl border border-[#124C3D]/15 bg-white p-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[#124C3D]"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-[#17382E] sm:text-sm">
              {strings.appDisclaimer}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
