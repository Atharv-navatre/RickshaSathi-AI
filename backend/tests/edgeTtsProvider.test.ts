import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { EdgeTtsProvider } from '../src/providers/edgeTtsProvider.js';
import { ProviderError } from '../src/providers/providerError.js';

function createMockChildProcess() {
  const proc = new EventEmitter() as EventEmitter & {
    stdin: PassThrough;
    stdout: PassThrough;
    stderr: PassThrough;
    killed: boolean;
    kill: ReturnType<typeof vi.fn>;
  };
  proc.stdin = new PassThrough();
  proc.stdout = new PassThrough();
  proc.stderr = new PassThrough();
  proc.killed = false;
  proc.kill = vi.fn(() => {
    proc.killed = true;
    return true;
  });
  return proc;
}

const baseEnv = {
  EDGE_TTS_VOICE_MR: 'mr-IN-AarohiNeural',
  EDGE_TTS_VOICE_HI: 'hi-IN-SwaraNeural',
  EDGE_TTS_VOICE_EN: 'en-IN-NeerjaNeural',
  EDGE_TTS_RATE: '+0%',
  EDGE_TTS_PYTHON: 'python',
};

describe('EdgeTtsProvider', () => {
  it('spawns Python with shell:false and UTF-8 env, sends Marathi/Hindi UTF-8 Buffer via stdin, and returns base64 MP3', async () => {
    for (const sample of [
      {
        text: 'नमस्कार, मी रिक्षासाथी आहे.',
        language: 'mr-IN' as const,
        voice: 'mr-IN-AarohiNeural',
      },
      {
        text: 'नमस्कार, मैं आपकी सहायता कैसे कर सकती हूँ?',
        language: 'hi-IN' as const,
        voice: 'hi-IN-SwaraNeural',
      },
    ]) {
      const proc = createMockChildProcess();
      const stdinChunks: Buffer[] = [];
      proc.stdin.on('data', (chunk: Buffer) => {
        stdinChunks.push(chunk);
      });

      const spawnMock = vi.fn(() => {
        queueMicrotask(() => {
          proc.stdout.write(Buffer.from([0xff, 0xf3, 0x64, 0xc4]));
          proc.stdout.end();
          proc.emit('close', 0, null);
        });
        return proc;
      });

      const provider = new EdgeTtsProvider({
        env: baseEnv,
        spawnImpl: spawnMock as never,
        scriptExistsImpl: () => true,
      });

      const res = await provider.synthesize({
        text: sample.text,
        language: sample.language,
      });

      expect(spawnMock).toHaveBeenCalledWith(
        'python',
        expect.arrayContaining([expect.stringContaining('edge_tts_bridge.py')]),
        expect.objectContaining({
          shell: false,
          env: expect.objectContaining({
            PYTHONUTF8: '1',
            PYTHONIOENCODING: 'utf-8',
          }),
        }),
      );
      const sentJson = JSON.parse(Buffer.concat(stdinChunks).toString('utf8'));
      expect(sentJson).toEqual({
        text: sample.text,
        voice: sample.voice,
        rate: '+0%',
      });
      expect(res.mimeType).toBe('audio/mpeg');
      expect(Buffer.from(res.audioBase64, 'base64')).toEqual(
        Buffer.from([0xff, 0xf3, 0x64, 0xc4]),
      );
    }
  });

  it('rejects when bridge script is missing', async () => {
    const provider = new EdgeTtsProvider({
      env: baseEnv,
      scriptExistsImpl: () => false,
    });

    await expect(
      provider.synthesize({ text: 'Hello', language: 'en-IN' }),
    ).rejects.toMatchObject({ code: 'not_configured', statusCode: 503 });
  });

  it('handles Python subprocess spawn error event', async () => {
    const proc = createMockChildProcess();
    const spawnMock = vi.fn(() => {
      queueMicrotask(() => {
        proc.emit('error', new Error('ENOENT'));
      });
      return proc;
    });

    const provider = new EdgeTtsProvider({
      env: baseEnv,
      spawnImpl: spawnMock as never,
      scriptExistsImpl: () => true,
    });

    await expect(
      provider.synthesize({ text: 'Hello', language: 'en-IN' }),
    ).rejects.toMatchObject({ code: 'not_configured', statusCode: 503 });
  });

  it('surfaces sanitized stderr on non-zero exit code', async () => {
    const proc = createMockChildProcess();
    const spawnMock = vi.fn(() => {
      queueMicrotask(() => {
        proc.stderr.write(Buffer.from('NoAudioReceived: stream empty\n'));
        proc.stderr.end();
        proc.emit('close', 1, null);
      });
      return proc;
    });

    const provider = new EdgeTtsProvider({
      env: baseEnv,
      spawnImpl: spawnMock as never,
      scriptExistsImpl: () => true,
    });

    await expect(
      provider.synthesize({ text: 'नमस्कार', language: 'mr-IN' }),
    ).rejects.toMatchObject({
      code: 'provider_error',
      statusCode: 502,
      message: expect.stringContaining('NoAudioReceived'),
    });
  });

  it('rejects empty generated audio', async () => {
    const proc = createMockChildProcess();
    const spawnMock = vi.fn(() => {
      queueMicrotask(() => {
        proc.stdout.end();
        proc.emit('close', 0, null);
      });
      return proc;
    });

    const provider = new EdgeTtsProvider({
      env: baseEnv,
      spawnImpl: spawnMock as never,
      scriptExistsImpl: () => true,
    });

    await expect(
      provider.synthesize({ text: 'नमस्कार', language: 'mr-IN' }),
    ).rejects.toMatchObject({ code: 'invalid_response', statusCode: 502 });
  });

  it('kills subprocess and throws timeout when Edge TTS hangs', async () => {
    const proc = createMockChildProcess();
    const spawnMock = vi.fn(() => proc);

    const provider = new EdgeTtsProvider({
      env: baseEnv,
      spawnImpl: spawnMock as never,
      scriptExistsImpl: () => true,
      timeoutMs: 30,
    });

    await expect(
      provider.synthesize({ text: 'Hello', language: 'en-IN' }),
    ).rejects.toBeInstanceOf(ProviderError);
    expect(proc.kill).toHaveBeenCalledTimes(1);
  });
});
