import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { ProviderError } from '../src/providers/providerError.js';
import type { SpeechProvider } from '../src/providers/speechProvider.js';

describe('Speech API routes (/api/v1/speech)', () => {
  const mockSpeechProvider: SpeechProvider = {
    providerName: 'mock-sarvam',
    transcribe: vi.fn(async () => ({
      transcript: 'काल संध्याकाळी सोलापूरमध्ये अपघात झाला.',
      detectedLanguage: 'mr-IN',
      provider: 'mock-sarvam',
      latencyMs: 120,
    })),
    synthesize: vi.fn(async () => ({
      audioBase64: Buffer.from('fake-mp3-audio').toString('base64'),
      mimeType: 'audio/mpeg',
      provider: 'mock-sarvam',
      latencyMs: 95,
    })),
  };

  const app = createApp({
    speechProvider: mockSpeechProvider,
    disableRateLimit: true,
  });

  it('POST /api/v1/speech/transcribe validates audio upload and returns transcript', async () => {
    const res = await request(app)
      .post('/api/v1/speech/transcribe')
      .field('language', 'mr-IN')
      .attach('audio', Buffer.from('webm-audio-bytes'), {
        filename: 'test.webm',
        contentType: 'audio/webm',
      });

    expect(res.status).toBe(200);
    expect(res.body.transcript).toBe(
      'काल संध्याकाळी सोलापूरमध्ये अपघात झाला.',
    );
    expect(res.body.detectedLanguage).toBe('mr-IN');
  });

  it('POST /api/v1/speech/transcribe rejects unsupported MIME types and missing files', async () => {
    const badMime = await request(app)
      .post('/api/v1/speech/transcribe')
      .field('language', 'mr-IN')
      .attach('audio', Buffer.from('text-file'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });

    expect(badMime.status).toBe(400);
    expect(badMime.body.code).toBe('unsupported_audio_format');

    const missing = await request(app)
      .post('/api/v1/speech/transcribe')
      .field('language', 'mr-IN');

    expect(missing.status).toBe(400);
  });

  it('POST /api/v1/speech/synthesize validates payload and returns base64 audio', async () => {
    const res = await request(app)
      .post('/api/v1/speech/synthesize')
      .send({ text: 'समजलं. कोणाला दुखापत झाली आहे का?', language: 'mr-IN' });

    expect(res.status).toBe(200);
    expect(res.body.mimeType).toBe('audio/mpeg');
    expect(typeof res.body.audioBase64).toBe('string');
  });

  it('surfaces sanitized provider errors on TTS failure', async () => {
    const failingSpeech: SpeechProvider = {
      providerName: 'mock-sarvam',
      transcribe: vi.fn(),
      synthesize: vi.fn().mockRejectedValue(
        new ProviderError('timeout', 504, 'Text-to-speech request timed out.'),
      ),
    };
    const errApp = createApp({
      speechProvider: failingSpeech,
      disableRateLimit: true,
    });

    const res = await request(errApp)
      .post('/api/v1/speech/synthesize')
      .send({ text: 'hello', language: 'en-IN' });

    expect(res.status).toBe(504);
    expect(res.body.code).toBe('timeout');
  });

  it('rejects oversized audio uploads (> 2 MB) with HTTP 413', async () => {
    const oversized = Buffer.alloc(2 * 1024 * 1024 + 64, 1);
    const res = await request(app)
      .post('/api/v1/speech/transcribe')
      .field('language', 'mr-IN')
      .attach('audio', oversized, {
        filename: 'huge.webm',
        contentType: 'audio/webm',
      });

    expect(res.status).toBe(413);
    expect(res.body.code).toBe('limit_file_size');
  });
});
