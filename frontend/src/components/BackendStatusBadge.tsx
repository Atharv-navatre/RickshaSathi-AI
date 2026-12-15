import { CheckCircle2, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import type { BackendHealthStatus } from '../types/health';

interface BackendStatusBadgeProps {
  health: BackendHealthStatus;
  onRetry: () => void;
}

export function BackendStatusBadge({ health, onRetry }: BackendStatusBadgeProps) {
  if (health.state === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm font-medium text-stone-700 shadow-xs"
      >
        <Loader2 className="h-4 w-4 animate-spin text-emerald-700" aria-hidden="true" />
        <span>Checking backend connection...</span>
      </div>
    );
  }

  if (health.state === 'connected') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-sm font-medium text-emerald-900"
      >
        <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
        <span>
          Backend connected
          {health.serviceName ? ` (${health.serviceName})` : ''}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm text-amber-950"
    >
      <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
      <span>Backend unavailable{health.errorMessage ? `: ${health.errorMessage}` : ''}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
