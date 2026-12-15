import type { ErrorRequestHandler, RequestHandler } from 'express';
import { MulterError } from 'multer';
import { ProviderError } from '../providers/providerError.js';
import { ReportError } from '../services/reportService.js';
import { SessionError } from '../services/sessionService.js';

/**
 * Returns a safe JSON 404 response for unmatched routes.
 */
export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: 'Not found',
  });
};

/**
 * Centralized error handler that prevents leaking stack traces or secrets.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  void _next;
  const isMalformedJson =
    err instanceof SyntaxError &&
    typeof (err as { status?: unknown }).status === 'number' &&
    (err as { status?: number }).status === 400;

  if (isMalformedJson) {
    res.status(400).json({
      error: 'Invalid JSON request body',
      code: 'invalid_json',
    });
    return;
  }

  if (err instanceof MulterError) {
    const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    res.status(status).json({
      error:
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Audio recording exceeds the maximum allowed size (2 MB).'
          : 'Invalid multipart audio upload.',
      code: err.code.toLowerCase(),
    });
    return;
  }

  if (err instanceof SessionError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof ReportError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.missingEssentialFields
        ? { missingEssentialFields: err.missingEssentialFields }
        : {}),
    });
    return;
  }

  if (err instanceof ProviderError) {
    if (err.retryAfterSeconds) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
    }
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      ...(err.retryAfterSeconds
        ? { retryAfterSeconds: err.retryAfterSeconds }
        : {}),
    });
    return;
  }

  const statusCode =
    typeof (err as { status?: unknown }).status === 'number' &&
    (err as { status: number }).status >= 400 &&
    (err as { status: number }).status < 600
      ? (err as { status: number }).status
      : 500;

  const message =
    statusCode < 500 && err instanceof Error
      ? err.message
      : 'Internal server error';

  if (statusCode >= 500) {
    console.error(
      '[api] Unhandled server error:',
      err instanceof Error ? err.message : 'Unknown error',
    );
  }

  res.status(statusCode).json({
    error: message,
  });
};
