import type { ErrorRequestHandler, RequestHandler } from 'express';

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
    console.error('[api] Unhandled server error:', err instanceof Error ? err.message : 'Unknown error');
  }

  res.status(statusCode).json({
    error: message,
  });
};
