import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { checkEdgeTtsRuntime } from './providers/edgeTtsProvider.js';

const env = loadEnv();
const app = createApp({ env });

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(
    `[api] RickshaSathi API listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`,
  );
  console.log(
    `[api] Groq conversation: ${env.GROQ_API_KEY && env.GROQ_MODEL ? `configured (${env.GROQ_MODEL})` : 'missing'}`,
  );
  console.log(
    `[api] Groq transcription (${env.STT_PROVIDER}): ${env.GROQ_API_KEY ? `configured (${env.GROQ_STT_MODEL})` : 'missing'}`,
  );

  if (env.TTS_PROVIDER === 'edge') {
    void checkEdgeTtsRuntime(env.EDGE_TTS_PYTHON).then((status) => {
      console.log(
        `[api] Edge TTS: ${status.available ? `runtime available (${status.pythonPath})` : `unavailable (${status.detail ?? 'unknown'})`}`,
      );
    });
  } else {
    console.log(`[api] TTS provider: ${env.TTS_PROVIDER}`);
  }
});

let isShuttingDown = false;

function shutdown(signal: string): void {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;
  console.log(`[api] Received ${signal}. Shutting down gracefully...`);

  server.close((err) => {
    if (err) {
      console.error('[api] Error during server close:', err.message);
      process.exit(1);
    }
    console.log('[api] Server closed cleanly.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[api] Forced shutdown after timeout.');
    process.exit(1);
  }, 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
