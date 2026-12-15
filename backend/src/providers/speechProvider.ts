import type { SupportedLanguage } from '../schemas/incident.js';

export interface TranscribeAudioRequest {
  audioBuffer: Buffer;
  mimeType: string;
  language: SupportedLanguage;
  filename?: string;
}

export interface TranscribeAudioResult {
  transcript: string;
  detectedLanguage: string | null;
  provider: string;
  latencyMs: number;
}

export interface SynthesizeSpeechRequest {
  text: string;
  language: SupportedLanguage;
}

export interface SynthesizeSpeechResult {
  audioBase64: string;
  mimeType: string;
  provider: string;
  latencyMs: number;
}

export interface SttProvider {
  readonly providerName: string;
  transcribe(request: TranscribeAudioRequest): Promise<TranscribeAudioResult>;
}

export interface TtsProvider {
  readonly providerName: string;
  synthesize(request: SynthesizeSpeechRequest): Promise<SynthesizeSpeechResult>;
}

export interface SpeechProvider extends SttProvider, TtsProvider {}

export class CompositeSpeechProvider implements SpeechProvider {
  readonly providerName: string;

  constructor(
    private readonly stt: SttProvider,
    private readonly tts: TtsProvider,
  ) {
    this.providerName = `${stt.providerName}+${tts.providerName}`;
  }

  transcribe(request: TranscribeAudioRequest): Promise<TranscribeAudioResult> {
    return this.stt.transcribe(request);
  }

  synthesize(request: SynthesizeSpeechRequest): Promise<SynthesizeSpeechResult> {
    return this.tts.synthesize(request);
  }
}
