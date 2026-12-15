import { vi } from 'vitest';
import type {
  SpeechRecognitionErrorEventLike,
  SpeechRecognitionEventLike,
  SpeechRecognitionInstance,
  SpeechRecognitionResultLike,
} from '../types/speech';

export class MockSpeechRecognition implements SpeechRecognitionInstance {
  static instances: MockSpeechRecognition[] = [];
  static deferStart = false;
  static deferStop = false;

  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;

  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null = null;
  onaudiostart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onsoundstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onspeechstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onresult:
    | ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void)
    | null = null;
  onspeechend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onsoundend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onaudioend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null =
    null;
  onerror:
    | ((
        this: SpeechRecognitionInstance,
        ev: SpeechRecognitionErrorEventLike,
      ) => void)
    | null = null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null = null;

  startCalls = 0;
  stopCalls = 0;
  abortCalls = 0;

  constructor() {
    MockSpeechRecognition.instances.push(this);
  }

  start(): void {
    this.startCalls += 1;
    if (!MockSpeechRecognition.deferStart) {
      this.onstart?.call(this, new Event('start'));
    }
  }

  stop(): void {
    this.stopCalls += 1;
    if (!MockSpeechRecognition.deferStop) {
      this.onend?.call(this, new Event('end'));
    }
  }

  abort(): void {
    this.abortCalls += 1;
  }

  emitResult(transcript: string, isFinal: boolean): void {
    const alternative = { transcript, confidence: 0.95 };
    const result: SpeechRecognitionResultLike = {
      isFinal,
      length: 1,
      item: () => alternative,
      0: alternative,
    };
    const event = {
      resultIndex: 0,
      results: {
        length: 1,
        item: () => result,
        0: result,
      },
    } as unknown as SpeechRecognitionEventLike;

    this.onresult?.call(this, event);
  }

  emitError(error: string): void {
    const event = { error } as SpeechRecognitionErrorEventLike;
    this.onerror?.call(this, event);
  }

  emitEnd(): void {
    this.onend?.call(this, new Event('end'));
  }
}

export class MockSpeechSynthesisUtterance {
  text: string;
  lang = '';
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  pitch = 1;
  onstart: ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void) | null =
    null;
  onend: ((this: SpeechSynthesisUtterance, ev: SpeechSynthesisEvent) => void) | null =
    null;
  onerror:
    | ((
        this: SpeechSynthesisUtterance,
        ev: SpeechSynthesisErrorEvent,
      ) => void)
    | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

export function createMockVoice(
  name: string,
  lang: string,
): SpeechSynthesisVoice {
  return {
    default: false,
    lang,
    localService: true,
    name,
    voiceURI: name,
  };
}

export function installMockSpeechApis(options?: {
  useWebkit?: boolean;
  voices?: SpeechSynthesisVoice[];
  secureContext?: boolean;
  deferStart?: boolean;
  deferStop?: boolean;
}) {
  MockSpeechRecognition.instances = [];
  MockSpeechRecognition.deferStart = options?.deferStart ?? false;
  MockSpeechRecognition.deferStop = options?.deferStop ?? false;
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const voices = options?.voices ?? [
    createMockVoice('Google मराठी', 'mr-IN'),
    createMockVoice('Google हिन्दी', 'hi-IN'),
    createMockVoice('Google UK English', 'en-IN'),
  ];

  const synthMock = {
    getVoices: vi.fn(() => voices),
    speak: vi.fn((utterance: MockSpeechSynthesisUtterance) => {
      utterances.push(utterance);
      utterance.onstart?.call(
        utterance as unknown as SpeechSynthesisUtterance,
        new Event('start') as SpeechSynthesisEvent,
      );
    }),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    onvoiceschanged: null,
  };

  Object.defineProperty(window, 'isSecureContext', {
    configurable: true,
    value: options?.secureContext ?? true,
  });

  if (options?.useWebkit) {
    delete (window as unknown as Record<string, unknown>).SpeechRecognition;
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition =
      MockSpeechRecognition;
  } else {
    (window as unknown as Record<string, unknown>).SpeechRecognition =
      MockSpeechRecognition;
    delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  }

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: synthMock,
  });
  (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
    MockSpeechSynthesisUtterance;

  return {
    synthMock,
    utterances,
    getLatestRecognition: () =>
      MockSpeechRecognition.instances[MockSpeechRecognition.instances.length - 1],
    getLatestUtterance: () => utterances[utterances.length - 1],
  };
}

export function clearMockSpeechApis(): void {
  delete (window as unknown as Record<string, unknown>).SpeechRecognition;
  delete (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
  delete (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance;
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: undefined,
  });
  Object.defineProperty(window, 'isSecureContext', {
    configurable: true,
    value: true,
  });
}
