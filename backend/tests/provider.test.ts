import { describe, expect, it, vi } from 'vitest';
import { GroqProvider } from '../src/providers/groqProvider.js';
import { ProviderError } from '../src/providers/providerError.js';
import { SarvamSpeechProvider } from '../src/providers/sarvamProvider.js';
import { createEmptyIncidentDraft } from '../src/schemas/incident.js';

describe('GroqProvider and SarvamSpeechProvider', () => {
  it('GroqProvider fails with actionable error when credentials or model are missing', async () => {
    const noKey = new GroqProvider({
      env: { GROQ_API_KEY: '', GROQ_MODEL: 'llama-3.3-70b-versatile' },
    });
    await expect(
      noKey.generateResponse({
        language: 'mr-IN',
        userMessage: 'hello',
        history: [],
        currentDraft: createEmptyIncidentDraft(),
      }),
    ).rejects.toMatchObject({ code: 'not_configured' });

    const noModel = new GroqProvider({
      env: { GROQ_API_KEY: 'test-key', GROQ_MODEL: '' },
    });
    await expect(
      noModel.generateResponse({
        language: 'mr-IN',
        userMessage: 'hello',
        history: [],
        currentDraft: createEmptyIncidentDraft(),
      }),
    ).rejects.toMatchObject({ code: 'model_unavailable' });
  });

  it('GroqProvider does not retry 401/429 and handles timeouts', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    });

    const provider = new GroqProvider({
      env: { GROQ_API_KEY: 'bad-key', GROQ_MODEL: 'llama-3.3-70b-versatile' },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(
      provider.generateResponse({
        language: 'en-IN',
        userMessage: 'test',
        history: [],
        currentDraft: createEmptyIncidentDraft(),
      }),
    ).rejects.toMatchObject({ code: 'invalid_credentials' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const abortMock = vi.fn().mockRejectedValue(
      Object.assign(new Error('Aborted'), { name: 'AbortError' }),
    );
    const timeoutProvider = new GroqProvider({
      env: { GROQ_API_KEY: 'test-key', GROQ_MODEL: 'llama-3.3-70b-versatile' },
      fetchImpl: abortMock as unknown as typeof fetch,
      timeoutMs: 50,
    });

    await expect(
      timeoutProvider.generateResponse({
        language: 'en-IN',
        userMessage: 'test',
        history: [],
        currentDraft: createEmptyIncidentDraft(),
      }),
    ).rejects.toBeInstanceOf(ProviderError);
    // 1 initial + 1 transient retry = 2 calls
    expect(abortMock).toHaveBeenCalledTimes(2);
  });

  it('SarvamSpeechProvider handles 402 insufficient credits and 429 rate limits without retry', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 402,
      json: async () => ({}),
    });

    const sarvam = new SarvamSpeechProvider({
      env: {
        SARVAM_API_KEY: 'test-sarvam-key',
        SARVAM_STT_MODEL: 'saaras:v4',
        SARVAM_TTS_MODEL: 'bulbul:v4-flash',
        SARVAM_TTS_SPEAKER_MR: 'meera_mr_news',
        SARVAM_TTS_SPEAKER_HI: 'kavya_hi_conversational',
        SARVAM_TTS_SPEAKER_EN: 'simran_en_customer',
      },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(
      sarvam.transcribe({
        audioBuffer: Buffer.from('fake-webm'),
        mimeType: 'audio/webm',
        language: 'mr-IN',
      }),
    ).rejects.toMatchObject({ code: 'insufficient_credits', statusCode: 402 });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: async () => ({}),
    });
    await expect(
      sarvam.synthesize({ text: 'नमस्कार', language: 'mr-IN' }),
    ).rejects.toMatchObject({ code: 'rate_limited', statusCode: 429 });
  });
});
