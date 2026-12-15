import type { AppEnv } from '../config/env.js';
import { buildSystemPrompt } from '../prompts/system.js';
import type {
  ConversationGenerationRequest,
  ConversationGenerationResult,
  ConversationProvider,
} from './conversationProvider.js';
import { parseRetryAfterHeader, ProviderError } from './providerError.js';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TRANSIENT_RETRIES = 1;

export interface GroqProviderOptions {
  env: Pick<AppEnv, 'GROQ_API_KEY' | 'GROQ_MODEL'>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
  };
}

export class GroqProvider implements ConversationProvider {
  readonly providerName = 'groq';
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(options: GroqProviderOptions) {
    this.apiKey = options.env.GROQ_API_KEY.trim();
    this.model = options.env.GROQ_MODEL.trim();
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async generateResponse(
    request: ConversationGenerationRequest,
  ): Promise<ConversationGenerationResult> {
    if (!this.apiKey) {
      throw new ProviderError(
        'not_configured',
        503,
        'AI conversation provider is not configured (GROQ_API_KEY missing).',
      );
    }
    if (!this.model) {
      throw new ProviderError(
        'model_unavailable',
        503,
        'AI model is not configured (GROQ_MODEL missing).',
      );
    }

    const systemPrompt = buildSystemPrompt(request.language, request.currentDraft);
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPrompt },
      ...request.history.map((turn) => ({
        role: turn.role,
        content: turn.content,
      })),
      { role: 'user', content: request.userMessage },
    ];

    if (request.repairPrompt) {
      messages.push({ role: 'user', content: request.repairPrompt });
    }

    let lastError: ProviderError | null = null;
    for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
      try {
        return await this.executeRequest(messages);
      } catch (err) {
        const providerErr =
          err instanceof ProviderError
            ? err
            : new ProviderError(
                'provider_error',
                502,
                'AI provider request failed.',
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
      new ProviderError('provider_error', 502, 'AI provider request failed.')
    );
  }

  private async executeRequest(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  ): Promise<ConversationGenerationResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const startedAt = Date.now();

    try {
      const response = await this.fetchImpl(GROQ_CHAT_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages,
          temperature: 0.2,
          max_tokens: 700,
          response_format: { type: 'json_object' },
        }),
        signal: controller.signal,
      });

      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        let errorCode = '';
        try {
          const errBody = (await response.json()) as GroqChatResponse;
          errorCode = errBody.error?.code ?? '';
        } catch {
          // Ignore non-JSON error body
        }

        if (response.status === 401 || response.status === 403) {
          throw new ProviderError(
            'invalid_credentials',
            502,
            'AI provider credentials are invalid.',
          );
        }
        if (response.status === 404 || errorCode === 'model_not_found') {
          throw new ProviderError(
            'model_unavailable',
            502,
            `Configured AI model "${this.model}" is unavailable.`,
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
              ? `AI provider rate limit reached. Please wait ${retryAfter} seconds and try again.`
              : 'AI provider rate limit reached. Please try again shortly.',
            false,
            retryAfter,
          );
        }
        if (response.status >= 500) {
          throw new ProviderError(
            'provider_error',
            502,
            'AI provider temporary server error.',
            true,
          );
        }
        throw new ProviderError(
          'provider_error',
          502,
          `AI provider rejected the request (HTTP ${response.status}).`,
        );
      }

      const data = (await response.json()) as GroqChatResponse;
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new ProviderError(
          'invalid_response',
          502,
          'AI provider returned an empty response.',
        );
      }

      return {
        rawContent: content,
        providerName: this.providerName,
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
          'AI provider request timed out.',
          true,
        );
      }
      throw new ProviderError(
        'provider_error',
        502,
        'Unable to reach AI provider.',
        true,
      );
    } finally {
      clearTimeout(timer);
    }
  }
}
