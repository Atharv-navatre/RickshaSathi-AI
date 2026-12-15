import fs from 'node:fs';
import path from 'node:path';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { BACKEND_ROOT, loadEnv, type AppEnv } from './config/env.js';
import { createConcurrencyLimiter } from './middleware/concurrencyLimiter.js';
import {
  createDemoAccessMiddleware,
  isValidDemoCode,
} from './middleware/demoAccess.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimiter.js';
import { EdgeTtsProvider } from './providers/edgeTtsProvider.js';
import { GroqProvider } from './providers/groqProvider.js';
import { GroqSpeechProvider } from './providers/groqSpeechProvider.js';
import { SarvamSpeechProvider } from './providers/sarvamProvider.js';
import {
  CompositeSpeechProvider,
  type SpeechProvider,
} from './providers/speechProvider.js';
import { createConversationRouter } from './routes/conversation.js';
import { healthRouter } from './routes/health.js';
import { createSpeechRouter } from './routes/speech.js';
import { ConversationService } from './services/conversationService.js';
import { ReportService } from './services/reportService.js';
import { SessionService } from './services/sessionService.js';

export interface CreateAppOptions {
  env?: AppEnv;
  sessionService?: SessionService;
  conversationService?: ConversationService;
  reportService?: ReportService;
  speechProvider?: SpeechProvider;
  disableRateLimit?: boolean;
  frontendDistDir?: string;
}

export function createSpeechProviderFromEnv(env: AppEnv): SpeechProvider {
  const sarvam = new SarvamSpeechProvider({ env });
  const stt =
    env.STT_PROVIDER === 'sarvam'
      ? sarvam
      : new GroqSpeechProvider({ env });
  const tts =
    env.TTS_PROVIDER === 'sarvam'
      ? sarvam
      : new EdgeTtsProvider({ env });

  return new CompositeSpeechProvider(stt, tts);
}

/**
 * Creates the Express application without binding to a network port.
 */
export function createApp(options?: CreateAppOptions): Express {
  const app = express();
  const env = options?.env ?? loadEnv();

  app.disable('x-powered-by');
  if (env.NODE_ENV === 'production') {
    // Trust 1 reverse-proxy hop (Render) without trusting spoofed X-Forwarded-For chains
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          mediaSrc: ["'self'", 'blob:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'https:', 'data:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '64kb' }));

  app.use(healthRouter);

  if (!options?.disableRateLimit) {
    app.use(
      '/api/v1/',
      createRateLimiter({
        windowMs: 60_000,
        maxRequests: 60,
      }),
    );
  }

  // Public demo access status & verification (never exposes the secret code)
  app.get('/api/v1/demo-access/status', (_req, res) => {
    res.status(200).json({
      required: env.DEMO_ACCESS_CODE.trim().length > 0,
    });
  });

  app.post('/api/v1/demo-access/verify', (req, res) => {
    const code =
      typeof req.body?.code === 'string' ? req.body.code : '';
    if (!isValidDemoCode(env.DEMO_ACCESS_CODE, code)) {
      res.status(401).json({
        error: 'Invalid demo access code.',
        code: 'demo_access_required',
      });
      return;
    }
    res.status(200).json({ ok: true });
  });

  // Protect expensive speech and AI endpoints with optional demo access gate & concurrency cap
  const demoGate = createDemoAccessMiddleware(env.DEMO_ACCESS_CODE);
  const concurrencyCap = createConcurrencyLimiter(6);
  app.use('/api/v1/speech', demoGate, concurrencyCap);
  app.use('/api/v1/conversations', demoGate, concurrencyCap);

  const speechProvider =
    options?.speechProvider ?? createSpeechProviderFromEnv(env);
  const sessionService = options?.sessionService ?? new SessionService();
  const conversationService =
    options?.conversationService ??
    new ConversationService(sessionService, new GroqProvider({ env }));
  const reportService =
    options?.reportService ?? new ReportService(sessionService);

  app.use(createSpeechRouter(speechProvider));
  app.use(createConversationRouter(conversationService, reportService));

  // Single-service production hosting: serve built React SPA if frontend/dist exists
  const frontendDistDir =
    options?.frontendDistDir ?? path.resolve(BACKEND_ROOT, '../frontend/dist');
  const indexHtmlPath = path.join(frontendDistDir, 'index.html');

  if (fs.existsSync(indexHtmlPath)) {
    app.use(express.static(frontendDistDir));
    app.get('*', (req, res, next) => {
      if (req.path === '/health' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(indexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
