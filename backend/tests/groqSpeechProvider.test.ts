import { describe, expect, it, vi } from 'vitest';
import { createSpeechProviderFromEnv } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import {
  GroqSpeechProvider,
  mapLanguageToGroqWhisper,
  MARATHI_WHISPER_PROMPT,
} from '../src/providers/groqSpeechProvider.js';
import { ProviderError } from '../src/providers/providerError.js';

describe('GroqSpeechProvider', () => {
  it('maps Indian locale codes to Whisper ISO-639-1 codes', () => {
    expect(mapLanguageToGroqWhisper('mr-IN')).toBe('mr');
    expect(mapLanguageToGroqWhisper('hi-IN')).toBe('hi');
    expect(mapLanguageToGroqWhisper('en-IN')).toBe('en');
  });

  it('sends multipart/form-data with Bearer auth and whisper-large-v3', async () => {
    let capturedUrl = '';
    let capturedAuth = '';
    let capturedBody: FormData | null = null;

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      capturedUrl = url;
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers.Authorization ?? '';
      capturedBody = init?.body as FormData;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          text: 'काल संध्याकाळी अपघात झाला.',
          language: 'mr',
        }),
      };
    });

    const provider = new GroqSpeechProvider({
      env: { GROQ_API_KEY: 'test-groq-key', GROQ_STT_MODEL: 'whisper-large-v3' },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const result = await provider.transcribe({
      audioBuffer: Buffer.from('fake-webm'),
      mimeType: 'audio/webm',
      language: 'mr-IN',
    });

    expect(capturedUrl).toBe(
      'https://api.groq.com/openai/v1/audio/transcriptions',
    );
    expect(capturedAuth).toBe('Bearer test-groq-key');
    expect(capturedBody?.get('model')).toBe('whisper-large-v3');
    expect(capturedBody?.get('language')).toBe('mr');
    expect(capturedBody?.get('temperature')).toBe('0');
    expect(capturedBody?.get('prompt')).toBe(MARATHI_WHISPER_PROMPT);
    expect(result.transcript).toBe('काल संध्याकाळी अपघात झाला.');
    expect(result.detectedLanguage).toBe('mr');
  });

  it('fails with not_configured when GROQ_API_KEY is missing and does not require SARVAM_API_KEY', async () => {
    const env = parseEnv({ GROQ_API_KEY: '', SARVAM_API_KEY: '' });
    const composite = createSpeechProviderFromEnv(env);
    expect(composite.providerName).toBe('groq-whisper+edge-tts');

    await expect(
      composite.transcribe({
        audioBuffer: Buffer.from('fake'),
        mimeType: 'audio/webm',
        language: 'mr-IN',
      }),
    ).rejects.toMatchObject({ code: 'not_configured', statusCode: 503 });
  });

  it('handles 429 rate limits without retry and timeouts with bounded retry', async () => {
    const rateLimitFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: new Headers({ 'retry-after': '12' }),
    });
    const stt = new GroqSpeechProvider({
      env: { GROQ_API_KEY: 'test-key', GROQ_STT_MODEL: 'whisper-large-v3' },
      fetchImpl: rateLimitFetch as unknown as typeof fetch,
    });

    await expect(
      stt.transcribe({
        audioBuffer: Buffer.from('fake'),
        mimeType: 'audio/webm',
        language: 'hi-IN',
      }),
    ).rejects.toMatchObject({
      code: 'rate_limited',
      statusCode: 429,
      retryAfterSeconds: 12,
    });
    expect(rateLimitFetch).toHaveBeenCalledTimes(1);

    const timeoutFetch = vi.fn().mockRejectedValue(
      Object.assign(new Error('Aborted'), { name: 'AbortError' }),
    );
    const timeoutStt = new GroqSpeechProvider({
      env: { GROQ_API_KEY: 'test-key', GROQ_STT_MODEL: 'whisper-large-v3' },
      fetchImpl: timeoutFetch as unknown as typeof fetch,
      timeoutMs: 30,
    });

    await expect(
      timeoutStt.transcribe({
        audioBuffer: Buffer.from('fake'),
        mimeType: 'audio/webm',
        language: 'en-IN',
      }),
    ).rejects.toBeInstanceOf(ProviderError);
    expect(timeoutFetch).toHaveBeenCalledTimes(2);
  });
});
