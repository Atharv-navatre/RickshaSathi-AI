import { useCallback, useEffect, useState } from 'react';
import { MicOff, ShieldAlert, FileText } from 'lucide-react';
import { BackendStatusBadge } from './components/BackendStatusBadge';
import { fetchBackendHealth } from './services/health';
import type { BackendHealthStatus } from './types/health';

export function App() {
  const [health, setHealth] = useState<BackendHealthStatus>({
    state: 'loading',
    serviceName: null,
    errorMessage: null,
  });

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

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-stone-900">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur-xs">
        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-emerald-950">
              RickshaSathi AI
            </h1>
            <p className="text-sm font-medium text-emerald-800">
              Speak. Report. Resolve.
            </p>
          </div>
          <BackendStatusBadge health={health} onRetry={() => void checkHealth()} />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-900 uppercase">
            <FileText className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Phase 1 Foundation
          </div>

          <h2 className="mt-4 text-xl font-semibold text-stone-900 sm:text-2xl">
            Multilingual Incident Documentation Assistant
          </h2>

          <p className="mt-3 text-base leading-relaxed text-stone-700">
            RickshaSathi AI helps Indian auto-rickshaw drivers document vehicle
            accidents clearly in Marathi, Hindi, or English through guided
            conversation and structured incident reports.
          </p>

          <div className="mt-6 rounded-xl border border-stone-200 bg-[#FAF8F4] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-200/80 text-stone-600">
                <MicOff className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  Voice Functionality Pending
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  Speech recognition, spoken responses, and AI-guided incident
                  extraction are not active yet. They will be added after voice
                  feasibility validation in the next phase.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-emerald-900/15 bg-emerald-50/60 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800"
                aria-hidden="true"
              />
              <p className="text-xs leading-relaxed text-emerald-950 sm:text-sm">
                <strong>Important Notice:</strong> RickshaSathi AI is an incident
                documentation assistant, not an official insurance claim
                submission platform. Generating a report does not mean an
                insurer has received, approved, or processed a claim.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
