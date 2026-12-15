import type { RequestHandler } from 'express';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
}

/**
 * Lightweight in-memory sliding-window rate limiter per client IP.
 */
export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const hits = new Map<string, number[]>();

  return (req, res, next) => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const timestamps = (hits.get(key) ?? []).filter((ts) => ts > cutoff);

    if (timestamps.length >= options.maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
}
