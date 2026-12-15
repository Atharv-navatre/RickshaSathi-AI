export type ProviderErrorCode =
  | 'not_configured'
  | 'invalid_credentials'
  | 'model_unavailable'
  | 'insufficient_credits'
  | 'rate_limited'
  | 'timeout'
  | 'invalid_response'
  | 'provider_error';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;

  constructor(
    code: ProviderErrorCode,
    statusCode: number,
    message: string,
    retryable = false,
    retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function parseRetryAfterHeader(
  headerValue: string | null | undefined,
): number | undefined {
  if (!headerValue) {
    return undefined;
  }
  const parsed = Number(headerValue.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }
  return Math.min(60, Math.max(1, Math.ceil(parsed)));
}
