import { createApp } from './app.js';
import { loadEnv } from './config/env.js';

const env = loadEnv();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(
    `[api] RickshaSathi API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
  );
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

  // Force exit if connections hang beyond 5s
  setTimeout(() => {
    console.error('[api] Forced shutdown after timeout.');
    process.exit(1);
  }, 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
