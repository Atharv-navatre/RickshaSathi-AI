import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { BACKEND_ROOT, type AppEnv } from '../config/env.js';
import type { SupportedLanguage } from '../schemas/incident.js';
import { ProviderError } from './providerError.js';
import type {
  SynthesizeSpeechRequest,
  SynthesizeSpeechResult,
  TtsProvider,
} from './speechProvider.js';

const DEFAULT_TTS_TIMEOUT_MS = 15_000;
const MAX_OUTPUT_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB safety cap

export const EDGE_TTS_SCRIPT_PATH = path.join(
  BACKEND_ROOT,
  'python',
  'edge_tts_bridge.py',
);

export function resolveEdgeTtsPython(configuredPython?: string): string {
  const explicit = configuredPython?.trim();
  if (explicit) {
    return explicit;
  }

  const winVenvPython = path.join(
    BACKEND_ROOT,
    '.venv',
    'Scripts',
    'python.exe',
  );
  if (fs.existsSync(winVenvPython)) {
    return winVenvPython;
  }

  const posixVenvPython = path.join(BACKEND_ROOT, '.venv', 'bin', 'python');
  if (fs.existsSync(posixVenvPython)) {
    return posixVenvPython;
  }

  return 'python';
}

export async function checkEdgeTtsRuntime(
  configuredPython?: string,
): Promise<{ available: boolean; pythonPath: string; detail?: string }> {
  const pythonPath = resolveEdgeTtsPython(configuredPython);
  if (!fs.existsSync(EDGE_TTS_SCRIPT_PATH)) {
    return {
      available: false,
      pythonPath,
      detail: 'Bridge script missing',
    };
  }

  return new Promise((resolve) => {
    let settled = false;
    const proc = spawn(pythonPath, ['-c', 'import edge_tts'], {
      shell: false,
      env: {
        ...process.env,
        PYTHONUTF8: '1',
        PYTHONIOENCODING: 'utf-8',
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill();
        resolve({ available: false, pythonPath, detail: 'Check timed out' });
      }
    }, 5000);

    proc.on('error', (err) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve({ available: false, pythonPath, detail: err.message });
      }
    });

    proc.on('close', (code) => {
      clearTimeout(timer);
      if (!settled) {
        settled = true;
        resolve(
          code === 0
            ? { available: true, pythonPath }
            : {
                available: false,
                pythonPath,
                detail: `edge_tts import exited with code ${String(code)}`,
              },
        );
      }
    });
  });
}

export interface EdgeTtsProviderOptions {
  env: Pick<
    AppEnv,
    | 'EDGE_TTS_VOICE_MR'
    | 'EDGE_TTS_VOICE_HI'
    | 'EDGE_TTS_VOICE_EN'
    | 'EDGE_TTS_RATE'
    | 'EDGE_TTS_PYTHON'
  >;
  spawnImpl?: typeof spawn;
  scriptExistsImpl?: (scriptPath: string) => boolean;
  timeoutMs?: number;
}

export class EdgeTtsProvider implements TtsProvider {
  readonly providerName = 'edge-tts';
  private readonly voices: Record<SupportedLanguage, string>;
  private readonly rate: string;
  private readonly pythonPath: string;
  private readonly spawnImpl: typeof spawn;
  private readonly scriptExistsImpl: (scriptPath: string) => boolean;
  private readonly timeoutMs: number;

  constructor(options: EdgeTtsProviderOptions) {
    this.voices = {
      'mr-IN': options.env.EDGE_TTS_VOICE_MR.trim() || 'mr-IN-AarohiNeural',
      'hi-IN': options.env.EDGE_TTS_VOICE_HI.trim() || 'hi-IN-SwaraNeural',
      'en-IN': options.env.EDGE_TTS_VOICE_EN.trim() || 'en-IN-NeerjaNeural',
    };
    this.rate = options.env.EDGE_TTS_RATE.trim() || '+0%';
    this.pythonPath = resolveEdgeTtsPython(options.env.EDGE_TTS_PYTHON);
    this.spawnImpl = options.spawnImpl ?? spawn;
    this.scriptExistsImpl =
      options.scriptExistsImpl ?? ((p: string) => fs.existsSync(p));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TTS_TIMEOUT_MS;
  }

  async synthesize(
    request: SynthesizeSpeechRequest,
  ): Promise<SynthesizeSpeechResult> {
    const voice = this.voices[request.language];
    if (!voice) {
      throw new ProviderError(
        'model_unavailable',
        503,
        `No Edge TTS voice configured for language ${request.language}.`,
      );
    }

    if (!this.scriptExistsImpl(EDGE_TTS_SCRIPT_PATH)) {
      throw new ProviderError(
        'not_configured',
        503,
        'Edge TTS bridge script is missing.',
      );
    }

    const startedAt = Date.now();
    const audioBuffer = await this.runBridge(request.text, voice);

    return {
      audioBase64: audioBuffer.toString('base64'),
      mimeType: 'audio/mpeg',
      provider: this.providerName,
      latencyMs: Date.now() - startedAt,
    };
  }

  private runBridge(text: string, voice: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      let proc: ChildProcess;
      try {
        proc = this.spawnImpl(this.pythonPath, [EDGE_TTS_SCRIPT_PATH], {
          shell: false,
          cwd: BACKEND_ROOT,
          env: {
            ...process.env,
            PYTHONUTF8: '1',
            PYTHONIOENCODING: 'utf-8',
          },
          stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'spawn failed';
        console.error('[edge-tts] Spawn exception:', {
          pythonPath: this.pythonPath,
          scriptPath: EDGE_TTS_SCRIPT_PATH,
          error: msg,
        });
        reject(
          new ProviderError(
            'not_configured',
            503,
            'Edge TTS Python runtime could not be started.',
          ),
        );
        return;
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      let stderrText = '';
      let settled = false;
      let timedOut = false;

      const finishWithError = (err: ProviderError) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (!proc.killed) {
          proc.kill();
        }
        reject(err);
      };

      const timer = setTimeout(() => {
        timedOut = true;
        finishWithError(
          new ProviderError(
            'timeout',
            504,
            'Text-to-speech synthesis timed out.',
          ),
        );
      }, this.timeoutMs);

      proc.stdout?.on('data', (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_OUTPUT_AUDIO_BYTES) {
          finishWithError(
            new ProviderError(
              'invalid_response',
              502,
              'Generated audio exceeded maximum allowed size.',
            ),
          );
          return;
        }
        chunks.push(chunk);
      });

      proc.stderr?.on('data', (chunk: Buffer) => {
        if (stderrText.length < 1000) {
          stderrText += chunk.toString('utf8');
        }
      });

      proc.on('error', (err) => {
        console.error('[edge-tts] Process error:', {
          pythonPath: this.pythonPath,
          scriptPath: EDGE_TTS_SCRIPT_PATH,
          error: err.message,
        });
        finishWithError(
          new ProviderError(
            'not_configured',
            503,
            'Edge TTS Python runtime is unavailable.',
          ),
        );
      });

      proc.on('close', (code, signal) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);

        if (code !== 0) {
          const sanitizedStderr = stderrText.trim().slice(0, 300);
          console.error('[edge-tts] Subprocess failed:', {
            pythonPath: this.pythonPath,
            scriptPath: EDGE_TTS_SCRIPT_PATH,
            cwd: BACKEND_ROOT,
            exitCode: code,
            signal,
            timedOut,
            audioBytes: totalBytes,
            stderr: sanitizedStderr || '(empty)',
          });
          reject(
            new ProviderError(
              'provider_error',
              502,
              sanitizedStderr
                ? `Edge TTS speech generation failed: ${sanitizedStderr}`
                : 'Edge TTS speech generation failed.',
            ),
          );
          return;
        }

        const audio = Buffer.concat(chunks);
        if (audio.length === 0) {
          reject(
            new ProviderError(
              'invalid_response',
              502,
              'Edge TTS returned empty audio.',
            ),
          );
          return;
        }

        resolve(audio);
      });

      const payloadBuffer = Buffer.from(
        JSON.stringify({
          text,
          voice,
          rate: this.rate,
        }),
        'utf8',
      );
      proc.stdin?.end(payloadBuffer);
    });
  }
}
