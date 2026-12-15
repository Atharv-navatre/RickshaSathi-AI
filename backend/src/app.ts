import express, { type Express } from 'express';
import helmet from 'helmet';
import { loadEnv, type AppEnv } from './config/env.js';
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
  app.use(helmet());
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

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
