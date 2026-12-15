import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';

function safeCodeMatch(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Optional server-side demo access gate for public deployments.
 * When DEMO_ACCESS_CODE is empty, requests pass through without a code.
 */
export function createDemoAccessMiddleware(demoAccessCode: string): RequestHandler {
  const expected = demoAccessCode.trim();

  return (req, res, next) => {
    if (!expected) {
      next();
      return;
    }

    const provided =
      typeof req.headers['x-demo-code'] === 'string'
        ? req.headers['x-demo-code'].trim()
        : '';

    if (!provided || !safeCodeMatch(expected, provided)) {
      res.status(401).json({
        error: 'Valid demo access code is required.',
        code: 'demo_access_required',
      });
      return;
    }

    next();
  };
}

export function isValidDemoCode(expected: string, provided: string): boolean {
  const trimmedExpected = expected.trim();
  if (!trimmedExpected) {
    return true;
  }
  return safeCodeMatch(trimmedExpected, provided.trim());
}
