import type { SpeechErrorCode } from './speech';

export type SupportedLanguageCode = 'mr-IN' | 'hi-IN' | 'en-IN';

export type VoiceControllerState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'error';

export type TranscriptSource = 'microphone' | 'typed' | 'assistant';

export interface TranscriptEntry {
  id: string;
  sender: 'user' | 'assistant';
  source: TranscriptSource;
  text: string;
  language: SupportedLanguageCode;
  timestamp: string;
  isLocalTestResponse?: boolean;
}

export type VoiceMatchType = 'exact' | 'base' | 'none';

export interface VoiceMatchResult {
  voice: SpeechSynthesisVoice | null;
  matchType: VoiceMatchType;
}

export interface LanguageConfig {
  code: SupportedLanguageCode;
  nativeLabel: string;
  englishLabel: string;
  greeting: string;
  acknowledgment: string;
  statuses: {
    idle: string;
    startingMic: string;
    listening: string;
    processing: string;
    speaking: string;
    error: string;
  };
  errors: Record<SpeechErrorCode, string> & {
    synthesisUnavailable: string;
    noMatchingVoice: string;
    synthesisFailed: string;
  };
  textPlaceholder: string;
  sendLabel: string;
}
