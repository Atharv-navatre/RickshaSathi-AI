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

  constructor(
    code: ProviderErrorCode,
    statusCode: number,
    message: string,
    retryable = false,
  ) {
    super(message);
    this.name = 'ProviderError';
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}
