import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { BackendStatusBadge } from './components/BackendStatusBadge';
import { ConversationWorkspace } from './components/voice/ConversationWorkspace';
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

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <ConversationWorkspace />

        <div className="rounded-xl border border-emerald-900/15 bg-emerald-50/60 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-800"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-emerald-950 sm:text-sm">
              <strong>Important Notice:</strong> RickshaSathi AI is an incident
              documentation assistant, not an official insurance claim
              submission platform. Generating a report does not mean an insurer
              has received, approved, or processed a claim.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
