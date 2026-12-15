import type { AppEnv } from '../config/env.js';
import type { SupportedLanguage } from '../schemas/incident.js';
import { ProviderError } from './providerError.js';
import type {
  SpeechProvider,
  SynthesizeSpeechRequest,
  SynthesizeSpeechResult,
  TranscribeAudioRequest,
  TranscribeAudioResult,
} from './speechProvider.js';

const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';
const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';
const STT_TIMEOUT_MS = 20_000;
const TTS_TIMEOUT_MS = 15_000;
const MAX_TRANSIENT_RETRIES = 1;

export interface SarvamProviderOptions {
  env: Pick<
    AppEnv,
    | 'SARVAM_API_KEY'
    | 'SARVAM_STT_MODEL'
    | 'SARVAM_TTS_MODEL'
    | 'SARVAM_TTS_SPEAKER_MR'
    | 'SARVAM_TTS_SPEAKER_HI'
    | 'SARVAM_TTS_SPEAKER_EN'
  >;
  fetchImpl?: typeof fetch;
}

interface SarvamSttResponse {
  transcript?: string;
  language_code?: string | null;
}

interface SarvamTtsResponse {
  audios?: string[];
}

function getExtensionForMime(mimeType: string): string {
  const base = mimeType.split(';')[0]?.trim().toLowerCase();
  switch (base) {
    case 'audio/webm':
      return 'webm';
    case 'audio/ogg':
    case 'audio/opus':
      return 'ogg';
    case 'audio/wav':
    case 'audio/wave':
    case 'audio/x-wav':
      return 'wav';
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'mp3';
    case 'audio/mp4':
    case 'audio/m4a':
    case 'audio/aac':
      return 'm4a';
    default:
      return 'webm';
  }
}

export class SarvamSpeechProvider implements SpeechProvider {
  readonly providerName = 'sarvam';
  private readonly apiKey: string;
  private readonly sttModel: string;
  private readonly ttsModel: string;
  private readonly speakers: Record<SupportedLanguage, string>;
  private readonly fetchImpl: typeof fetch;

  constructor(options: SarvamProviderOptions) {
    this.apiKey = options.env.SARVAM_API_KEY.trim();
    this.sttModel = options.env.SARVAM_STT_MODEL.trim();
    this.ttsModel = options.env.SARVAM_TTS_MODEL.trim();
    this.speakers = {
      'mr-IN': options.env.SARVAM_TTS_SPEAKER_MR.trim(),
      'hi-IN': options.env.SARVAM_TTS_SPEAKER_HI.trim(),
      'en-IN': options.env.SARVAM_TTS_SPEAKER_EN.trim(),
    };
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async transcribe(
    request: TranscribeAudioRequest,
  ): Promise<TranscribeAudioResult> {
    if (!this.apiKey) {
      throw new ProviderError(
        'not_configured',
        503,
        'Speech-to-text provider is not configured (SARVAM_API_KEY missing).',
      );
    }

    let lastError: ProviderError | null = null;
    for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
      try {
        return await this.executeTranscribe(request);
      } catch (err) {
        const providerErr =
          err instanceof ProviderError
            ? err
            : new ProviderError(
                'provider_error',
                502,
                'Speech-to-text request failed.',
                true,
              );
        lastError = providerErr;
        if (!providerErr.retryable || attempt === MAX_TRANSIENT_RETRIES) {
          throw providerErr;
        }
      }
    }

    throw (
      lastError ??
      new ProviderError('provider_error', 502, 'Speech-to-text request failed.')
    );
  }

  private async executeTranscribe(
    request: TranscribeAudioRequest,
  ): Promise<TranscribeAudioResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), STT_TIMEOUT_MS);
    const startedAt = Date.now();

    try {
      const formData = new FormData();
      const ext = getExtensionForMime(request.mimeType);
      const safeName = request.filename || `recording.${ext}`;
      const blob = new Blob([new Uint8Array(request.audioBuffer)], {
        type: request.mimeType,
      });

      formData.append('file', blob, safeName);
      formData.append('model', this.sttModel);
      formData.append('language_code', request.language);
      formData.append('mode', 'transcribe');

      const response = await this.fetchImpl(SARVAM_STT_URL, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.apiKey,
        },
        body: formData,
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startedAt;
      if (!response.ok) {
        this.throwForStatus(response.status, 'Speech-to-text');
      }

      const data = (await response.json()) as SarvamSttResponse;
      if (typeof data.transcript !== 'string') {
        throw new ProviderError(
          'invalid_response',
          502,
          'Speech-to-text provider returned an invalid payload.',
        );
      }

      return {
        transcript: data.transcript.trim(),
        detectedLanguage:
          typeof data.language_code === 'string' ? data.language_code : null,
        provider: this.providerName,
        latencyMs,
      };
    } catch (err) {
      if (err instanceof ProviderError) {
        throw err;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ProviderError(
          'timeout',
          504,
          'Speech-to-text request timed out.',
          true,
        );
      }
      throw new ProviderError(
        'provider_error',
        502,
        'Unable to reach speech-to-text provider.',
        true,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async synthesize(
    request: SynthesizeSpeechRequest,
  ): Promise<SynthesizeSpeechResult> {
    if (!this.apiKey) {
      throw new ProviderError(
        'not_configured',
        503,
        'Text-to-speech provider is not configured (SARVAM_API_KEY missing).',
      );
    }

    const speaker = this.speakers[request.language];
    if (!speaker) {
      throw new ProviderError(
        'model_unavailable',
        503,
        `No TTS speaker configured for language ${request.language}.`,
      );
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);
    const startedAt = Date.now();

    try {
      const response = await this.fetchImpl(SARVAM_TTS_URL, {
        method: 'POST',
        headers: {
          'api-subscription-key': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: request.text,
          language_code: request.language,
          model: this.ttsModel,
          speaker,
          output_audio_codec: 'mp3',
        }),
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startedAt;
      if (!response.ok) {
        this.throwForStatus(response.status, 'Text-to-speech');
      }

      const data = (await response.json()) as SarvamTtsResponse;
      const audioBase64 = data.audios?.[0];
      if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
        throw new ProviderError(
          'invalid_response',
          502,
          'Text-to-speech provider returned empty audio.',
        );
      }

      return {
        audioBase64,
        mimeType: 'audio/mpeg',
        provider: this.providerName,
        latencyMs,
      };
    } catch (err) {
      if (err instanceof ProviderError) {
        throw err;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ProviderError(
          'timeout',
          504,
          'Text-to-speech request timed out.',
        );
      }
      throw new ProviderError(
        'provider_error',
        502,
        'Unable to reach text-to-speech provider.',
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private throwForStatus(status: number, label: string): never {
    if (status === 401 || status === 403) {
      throw new ProviderError(
        'invalid_credentials',
        502,
        `${label} provider credentials are invalid.`,
      );
    }
    if (status === 402) {
      throw new ProviderError(
        'insufficient_credits',
        402,
        `${label} provider account has insufficient credits.`,
      );
    }
    if (status === 429) {
      throw new ProviderError(
        'rate_limited',
        429,
        `${label} provider rate limit reached. Please try again shortly.`,
      );
    }
    if (status >= 500) {
      throw new ProviderError(
        'provider_error',
        502,
        `${label} provider temporary server error.`,
        true,
      );
    }
    throw new ProviderError(
      'provider_error',
      502,
      `${label} provider rejected the request (HTTP ${status}).`,
    );
  }
}
