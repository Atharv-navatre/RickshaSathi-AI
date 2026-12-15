import type { AppEnv } from '../config/env.js';
import type { SupportedLanguage } from '../schemas/incident.js';
import { parseRetryAfterHeader, ProviderError } from './providerError.js';
import type {
  SttProvider,
  TranscribeAudioRequest,
  TranscribeAudioResult,
} from './speechProvider.js';

const GROQ_TRANSCRIPTION_URL =
  'https://api.groq.com/openai/v1/audio/transcriptions';
const STT_TIMEOUT_MS = 20_000;
const MAX_TRANSIENT_RETRIES = 1;

const GROQ_LANGUAGE_MAP: Record<SupportedLanguage, string> = {
  'mr-IN': 'mr',
  'hi-IN': 'hi',
  'en-IN': 'en',
};

/**
 * Domain vocabulary prompt used strictly as a Marathi transcription aid
 * (contains no fictional incident facts, locations, or times).
 */
export const MARATHI_WHISPER_PROMPT =
  'रिक्षा, अपघात, धडक, मागचा भाग, पुढचा भाग, टेल लाइट, नुकसान, दुखापत, सोलापूर, सात रस्ता, संध्याकाळी, सकाळी, दुपारी, वाजता, काल, परवा, साक्षीदार, वाहन, चालक.';

export function mapLanguageToGroqWhisper(
  language: SupportedLanguage,
): string {
  return GROQ_LANGUAGE_MAP[language];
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

export interface GroqSpeechProviderOptions {
  env: Pick<AppEnv, 'GROQ_API_KEY' | 'GROQ_STT_MODEL'>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface GroqTranscriptionResponse {
  text?: string;
  language?: string;
}

export class GroqSpeechProvider implements SttProvider {
  readonly providerName = 'groq-whisper';
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: GroqSpeechProviderOptions) {
    this.apiKey = options.env.GROQ_API_KEY.trim();
    this.model = options.env.GROQ_STT_MODEL.trim() || 'whisper-large-v3';
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? STT_TIMEOUT_MS;
  }

  async transcribe(
    request: TranscribeAudioRequest,
  ): Promise<TranscribeAudioResult> {
    if (!this.apiKey) {
      throw new ProviderError(
        'not_configured',
        503,
        'Speech-to-text provider is not configured (GROQ_API_KEY missing).',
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
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const startedAt = Date.now();

    try {
      const formData = new FormData();
      const ext = getExtensionForMime(request.mimeType);
      const safeName = request.filename || `recording.${ext}`;
      const blob = new Blob([new Uint8Array(request.audioBuffer)], {
        type: request.mimeType,
      });

      formData.append('file', blob, safeName);
      formData.append('model', this.model);
      formData.append('language', mapLanguageToGroqWhisper(request.language));
      formData.append('response_format', 'verbose_json');
      formData.append('temperature', '0');
      if (request.language === 'mr-IN') {
        formData.append('prompt', MARATHI_WHISPER_PROMPT);
      }

      const response = await this.fetchImpl(GROQ_TRANSCRIPTION_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: formData,
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new ProviderError(
            'invalid_credentials',
            502,
            'Speech-to-text provider credentials are invalid.',
          );
        }
        if (response.status === 429) {
          const retryAfter = parseRetryAfterHeader(
            response.headers?.get?.('retry-after'),
          );
          throw new ProviderError(
            'rate_limited',
            429,
            retryAfter
              ? `Speech-to-text rate limit reached. Please wait ${retryAfter} seconds and try again.`
              : 'Speech-to-text rate limit reached. Please try again shortly.',
            false,
            retryAfter,
          );
        }
        if (response.status === 404) {
          throw new ProviderError(
            'model_unavailable',
            502,
            `Configured Whisper model "${this.model}" is unavailable.`,
          );
        }
        if (response.status >= 500) {
          throw new ProviderError(
            'provider_error',
            502,
            'Speech-to-text provider temporary server error.',
            true,
          );
        }
        throw new ProviderError(
          'provider_error',
          502,
          `Speech-to-text provider rejected the request (HTTP ${response.status}).`,
        );
      }

      const data = (await response.json()) as GroqTranscriptionResponse;
      if (typeof data.text !== 'string') {
        throw new ProviderError(
          'invalid_response',
          502,
          'Speech-to-text provider returned an invalid payload.',
        );
      }

      return {
        transcript: data.text.trim(),
        detectedLanguage:
          typeof data.language === 'string' ? data.language : null,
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
}
