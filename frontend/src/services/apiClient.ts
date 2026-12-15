import type {
  CreateConversationResponse,
  IncidentDraft,
  SendMessageResponse,
  SynthesizeResponse,
  TranscribeResponse,
} from '../types/conversation';
import type {
  FinalizedIncidentReport,
  UpdateDraftResponse,
} from '../types/report';
import type { SupportedLanguageCode } from '../types/voice';

const DEMO_CODE_STORAGE_KEY = 'rickshasathi.demoCode';

export function getStoredDemoCode(): string {
  try {
    return window.sessionStorage.getItem(DEMO_CODE_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredDemoCode(code: string): void {
  try {
    window.sessionStorage.setItem(DEMO_CODE_STORAGE_KEY, code.trim());
  } catch {
    // Ignore sessionStorage errors
  }
}

function getDemoHeaders(): Record<string, string> {
  const code = getStoredDemoCode();
  return code ? { 'x-demo-code': code } : {};
}

export async function fetchDemoAccessStatus(
  signal?: AbortSignal,
): Promise<{ required: boolean }> {
  const response = await fetch('/api/v1/demo-access/status', { signal });
  if (!response.ok) {
    return { required: false };
  }
  return (await response.json()) as { required: boolean };
}

export async function verifyDemoAccessCode(code: string): Promise<boolean> {
  const response = await fetch('/api/v1/demo-access/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) {
    return false;
  }
  setStoredDemoCode(code);
  return true;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ApiClientError(
        response.status,
        'http_error',
        `Request failed with HTTP ${response.status}.`,
      );
    }
    throw new ApiClientError(
      response.status,
      'invalid_json',
      'Server returned an invalid response.',
    );
  }

  if (!response.ok) {
    const errObj = payload as { error?: string; code?: string };
    throw new ApiClientError(
      response.status,
      errObj.code ?? 'http_error',
      errObj.error ?? `Request failed with HTTP ${response.status}.`,
    );
  }

  return payload as T;
}

export async function transcribeAudio(
  audioBlob: Blob,
  language: SupportedLanguageCode,
  signal?: AbortSignal,
): Promise<TranscribeResponse> {
  const formData = new FormData();
  const ext = audioBlob.type.includes('ogg')
    ? 'ogg'
    : audioBlob.type.includes('mp4')
      ? 'm4a'
      : 'webm';
  formData.append('audio', audioBlob, `recording.${ext}`);
  formData.append('language', language);

  const response = await fetch('/api/v1/speech/transcribe', {
    method: 'POST',
    headers: getDemoHeaders(),
    body: formData,
    signal,
  });

  return parseJsonOrThrow<TranscribeResponse>(response);
}

export async function synthesizeSpeech(
  text: string,
  language: SupportedLanguageCode,
  signal?: AbortSignal,
): Promise<SynthesizeResponse> {
  const response = await fetch('/api/v1/speech/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getDemoHeaders() },
    body: JSON.stringify({ text, language }),
    signal,
  });

  return parseJsonOrThrow<SynthesizeResponse>(response);
}

export async function createConversation(
  language: SupportedLanguageCode,
  signal?: AbortSignal,
): Promise<CreateConversationResponse> {
  const response = await fetch('/api/v1/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getDemoHeaders() },
    body: JSON.stringify({ language }),
    signal,
  });

  return parseJsonOrThrow<CreateConversationResponse>(response);
}

export async function sendConversationMessage(
  sessionId: string,
  params: {
    messageId: string;
    message: string;
    language: SupportedLanguageCode;
  },
  signal?: AbortSignal,
): Promise<SendMessageResponse> {
  const response = await fetch(`/api/v1/conversations/${sessionId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getDemoHeaders() },
    body: JSON.stringify(params),
    signal,
  });

  return parseJsonOrThrow<SendMessageResponse>(response);
}

export async function deleteConversation(sessionId: string): Promise<void> {
  await fetch(`/api/v1/conversations/${sessionId}`, {
    method: 'DELETE',
    headers: getDemoHeaders(),
  });
}

export async function updateConversationDraft(
  sessionId: string,
  params: {
    expectedRevision: number;
    draft: IncidentDraft;
    language?: SupportedLanguageCode;
  },
  signal?: AbortSignal,
): Promise<UpdateDraftResponse> {
  const response = await fetch(`/api/v1/conversations/${sessionId}/draft`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...getDemoHeaders() },
    body: JSON.stringify(params),
    signal,
  });

  return parseJsonOrThrow<UpdateDraftResponse>(response);
}

export async function finalizeConversationReport(
  sessionId: string,
  params: {
    expectedRevision: number;
    confirmed: true;
    language: SupportedLanguageCode;
  },
  signal?: AbortSignal,
): Promise<FinalizedIncidentReport> {
  const response = await fetch(`/api/v1/conversations/${sessionId}/finalize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getDemoHeaders() },
    body: JSON.stringify(params),
    signal,
  });

  return parseJsonOrThrow<FinalizedIncidentReport>(response);
}
