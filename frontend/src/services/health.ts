import type { HealthResponse } from '../types/health';

const HEALTH_TIMEOUT_MS = 5000;

/**
 * Fetches backend health status via same-origin relative path (/health).
 */
export async function fetchBackendHealth(
  signal?: AbortSignal,
): Promise<HealthResponse> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetch('/health', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Health check failed with HTTP ${response.status}`);
    }

    const data: unknown = await response.json();
    if (
      typeof data !== 'object' ||
      data === null ||
      (data as Partial<HealthResponse>).status !== 'ok' ||
      typeof (data as Partial<HealthResponse>).service !== 'string'
    ) {
      throw new Error('Unexpected health response payload');
    }

    return data as HealthResponse;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
