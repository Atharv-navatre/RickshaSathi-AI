import type { RequestHandler } from 'express';

/**
 * Bounds global concurrent in-flight AI/speech requests to protect free-tier quotas.
 */
export function createConcurrencyLimiter(maxConcurrent: number): RequestHandler {
  let active = 0;

  return (_req, res, next) => {
    if (active >= maxConcurrent) {
      res.status(503).json({
        error:
          'Demo server is currently busy handling other requests. Please try again in a moment.',
        code: 'server_busy',
      });
      return;
    }

    active += 1;
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        active = Math.max(0, active - 1);
      }
    };

    res.on('finish', release);
    res.on('close', release);
    next();
  };
}
