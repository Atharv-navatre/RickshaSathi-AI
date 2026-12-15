export type SpeechErrorCode =
  | 'permission-denied'
  | 'no-microphone'
  | 'no-speech'
  | 'network'
  | 'unsupported'
  | 'unsupported-language'
  | 'aborted'
  | 'unexpected';

export type SpeechRecognitionLifecyclePhase =
  | 'idle'
  | 'starting'
  | 'waiting_for_speech'
  | 'speech_detected'
  | 'processing'
  | 'completed'
  | 'failed';

export interface SpeechDiagnosticEvent {
  id: string;
  sessionId: number;
  language: string;
  eventName:
    | 'start_requested'
    | 'onstart'
    | 'onaudiostart'
    | 'onsoundstart'
    | 'onspeechstart'
    | 'onresult'
    | 'onspeechend'
    | 'onsoundend'
    | 'onaudioend'
    | 'onerror'
    | 'onend';
  timestamp: string;
  errorCode?: string;
  isFinal?: boolean;
  resultCount?: number;
}

export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternativeLike;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onaudiostart?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onsoundstart?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onspeechstart?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void)
    | null;
  onspeechend?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onsoundend?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onaudioend?: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onerror:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void)
    | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export interface SpeechRecognitionCapability {
  isSupported: boolean;
  isSecureContext: boolean;
  apiName: 'SpeechRecognition' | 'webkitSpeechRecognition' | null;
}

export interface SpeechErrorInfo {
  code: SpeechErrorCode;
  message: string;
}
