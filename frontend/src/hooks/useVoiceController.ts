import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGE_CONFIGS } from '../config/languages';
import type {
  SpeechDiagnosticEvent,
  SpeechRecognitionCapability,
  SpeechRecognitionLifecyclePhase,
} from '../types/speech';
import type {
  SupportedLanguageCode,
  TranscriptEntry,
  TranscriptSource,
  VoiceControllerState,
  VoiceMatchResult,
} from '../types/voice';
import { useSpeechRecognition } from './useSpeechRecognition';
import {
  useSpeechSynthesis,
  type SynthesisDiagnosticEvent,
  type SynthesisPlaybackStatus,
} from './useSpeechSynthesis';

function createEntryId(prefix: 'user' | 'assistant'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UseVoiceControllerOptions {
  initialLanguage?: SupportedLanguageCode;
  isDiagnosticMicActive?: boolean;
}

export interface UseVoiceControllerResult {
  language: SupportedLanguageCode;
  state: VoiceControllerState;
  recognitionPhase: SpeechRecognitionLifecyclePhase;
  isRecognitionActive: boolean;
  hasStarted: boolean;
  interimTranscript: string;
  transcript: readonly TranscriptEntry[];
  errorMessage: string | null;
  synthesisNotice: string | null;
  lastAssistantMessage: TranscriptEntry | null;
  recognitionCapability: SpeechRecognitionCapability;
  diagnosticEvents: readonly SpeechDiagnosticEvent[];
  synthesisSupported: boolean;
  synthesisVoices: readonly SpeechSynthesisVoice[];
  voiceMatch: VoiceMatchResult;
  playbackStatus: SynthesisPlaybackStatus;
  lastSynthesisEvent: SynthesisDiagnosticEvent | null;
  changeLanguage: (nextLanguage: SupportedLanguageCode) => void;
  startVoiceTest: () => void;
  testSelectedVoice: () => void;
  startListening: () => void;
  stopListening: () => void;
  stopSpeaking: () => void;
  replayLastResponse: () => void;
  submitText: (rawText: string) => boolean;
  clearConversation: () => void;
  clearDiagnostics: () => void;
  dismissError: () => void;
}

export function useVoiceController(
  initialOrOptions:
    | SupportedLanguageCode
    | UseVoiceControllerOptions = DEFAULT_LANGUAGE,
): UseVoiceControllerResult {
  const options: UseVoiceControllerOptions =
    typeof initialOrOptions === 'string'
      ? { initialLanguage: initialOrOptions }
      : initialOrOptions;

  const initialLanguage = options.initialLanguage ?? DEFAULT_LANGUAGE;
  const isDiagnosticMicActive = options.isDiagnosticMicActive ?? false;

  const [language, setLanguage] = useState<SupportedLanguageCode>(initialLanguage);
  const [state, setState] = useState<VoiceControllerState>('idle');
  const [hasStarted, setHasStarted] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [synthesisNotice, setSynthesisNotice] = useState<string | null>(null);

  const stateRef = useRef<VoiceControllerState>(state);
  const languageRef = useRef<SupportedLanguageCode>(language);
  const epochRef = useRef(0);
  const processingRef = useRef(false);
  const recognitionActiveRef = useRef(false);
  const pendingSpeechRef = useRef<{
    text: string;
    language: SupportedLanguageCode;
    epoch: number;
  } | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const setControllerState = useCallback((nextState: VoiceControllerState) => {
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  const synthesis = useSpeechSynthesis({
    language,
    onStart: () => {
      if (recognitionActiveRef.current) {
        return;
      }
      setControllerState('speaking');
    },
    onEnd: () => {
      if (stateRef.current === 'speaking') {
        setControllerState('idle');
      }
    },
    onError: (msg) => {
      setSynthesisNotice(msg);
      if (stateRef.current === 'speaking' || stateRef.current === 'processing') {
        setControllerState('idle');
      }
    },
  });

  const speakOrShowNotice = useCallback(
    (text: string, targetLang: SupportedLanguageCode) => {
      if (recognitionActiveRef.current) {
        pendingSpeechRef.current = {
          text,
          language: targetLang,
          epoch: epochRef.current,
        };
        setControllerState('processing');
        return;
      }

      setSynthesisNotice(null);
      const started = synthesis.speak(text, targetLang);
      if (started) {
        setControllerState('speaking');
      } else {
        setControllerState('idle');
      }
    },
    [setControllerState, synthesis],
  );

  const processUserMessage = useCallback(
    (
      rawText: string,
      targetLang: SupportedLanguageCode,
      source: Exclude<TranscriptSource, 'assistant'>,
      waitForRecognitionEnd: boolean,
    ): boolean => {
      const trimmed = rawText.trim();
      if (!trimmed) {
        return false;
      }
      if (
        processingRef.current ||
        stateRef.current === 'speaking' ||
        synthesis.isSpeakingRef.current
      ) {
        return false;
      }

      processingRef.current = true;
      const currentEpoch = epochRef.current;
      setControllerState('processing');
      setErrorMessage(null);
      setHasStarted(true);

      const now = new Date().toISOString();
      const userEntry: TranscriptEntry = {
        id: createEntryId('user'),
        sender: 'user',
        source,
        text: trimmed,
        language: targetLang,
        timestamp: now,
      };

      const ackText = LANGUAGE_CONFIGS[targetLang].acknowledgment;
      const assistantEntry: TranscriptEntry = {
        id: createEntryId('assistant'),
        sender: 'assistant',
        source: 'assistant',
        text: ackText,
        language: targetLang,
        timestamp: now,
        isLocalTestResponse: true,
      };

      if (epochRef.current !== currentEpoch) {
        processingRef.current = false;
        return false;
      }

      setTranscript((prev) => [...prev, userEntry, assistantEntry]);
      processingRef.current = false;

      if (waitForRecognitionEnd && recognitionActiveRef.current) {
        pendingSpeechRef.current = {
          text: ackText,
          language: targetLang,
          epoch: currentEpoch,
        };
      } else {
        speakOrShowNotice(ackText, targetLang);
      }
      return true;
    },
    [setControllerState, speakOrShowNotice, synthesis.isSpeakingRef],
  );

  const recognition = useSpeechRecognition({
    language,
    onFinalTranscript: (finalText) => {
      processUserMessage(finalText, languageRef.current, 'microphone', true);
    },
    onError: (speechErr) => {
      recognitionActiveRef.current = false;
      pendingSpeechRef.current = null;
      if (speechErr.code === 'aborted') {
        if (stateRef.current === 'listening') {
          setControllerState('idle');
        }
        return;
      }
      setErrorMessage(speechErr.message);
      setControllerState('error');
    },
    onEnd: () => {
      recognitionActiveRef.current = false;
      const pending = pendingSpeechRef.current;
      pendingSpeechRef.current = null;

      if (pending && pending.epoch === epochRef.current) {
        speakOrShowNotice(pending.text, pending.language);
        return;
      }

      if (stateRef.current === 'listening' && !processingRef.current) {
        setControllerState('idle');
      }
    },
  });

  const startVoiceTest = useCallback(() => {
    if (
      stateRef.current === 'processing' ||
      stateRef.current === 'speaking' ||
      recognitionActiveRef.current
    ) {
      return;
    }

    recognition.cancelListening();
    synthesis.stop();
    pendingSpeechRef.current = null;
    setErrorMessage(null);
    setSynthesisNotice(null);
    setHasStarted(true);

    const activeLang = languageRef.current;
    const greeting = LANGUAGE_CONFIGS[activeLang].greeting;
    const greetingEntry: TranscriptEntry = {
      id: createEntryId('assistant'),
      sender: 'assistant',
      source: 'assistant',
      text: greeting,
      language: activeLang,
      timestamp: new Date().toISOString(),
      isLocalTestResponse: true,
    };

    setTranscript((prev) => [...prev, greetingEntry]);
    speakOrShowNotice(greeting, activeLang);
  }, [recognition, speakOrShowNotice, synthesis]);

  const testSelectedVoice = useCallback(() => {
    if (
      stateRef.current === 'listening' ||
      stateRef.current === 'processing' ||
      recognitionActiveRef.current
    ) {
      return;
    }
    const activeLang = languageRef.current;
    speakOrShowNotice(LANGUAGE_CONFIGS[activeLang].greeting, activeLang);
  }, [speakOrShowNotice]);

  const startListening = useCallback(() => {
    const browserSpeaking =
      typeof window !== 'undefined' && Boolean(window.speechSynthesis?.speaking);

    if (
      isDiagnosticMicActive ||
      recognitionActiveRef.current ||
      stateRef.current === 'listening' ||
      stateRef.current === 'processing' ||
      stateRef.current === 'speaking' ||
      synthesis.isSpeakingRef.current ||
      browserSpeaking
    ) {
      return;
    }

    setErrorMessage(null);
    setSynthesisNotice(null);
    pendingSpeechRef.current = null;
    recognition.clearError();

    const started = recognition.startListening(languageRef.current);
    if (started) {
      recognitionActiveRef.current = true;
      setHasStarted(true);
      setControllerState('listening');
    } else {
      recognitionActiveRef.current = false;
      setControllerState('error');
    }
  }, [isDiagnosticMicActive, recognition, setControllerState, synthesis.isSpeakingRef]);

  const stopListening = useCallback(() => {
    recognition.stopListening();
    if (stateRef.current === 'listening' && !pendingSpeechRef.current) {
      setControllerState('idle');
    }
  }, [recognition, setControllerState]);

  const stopSpeaking = useCallback(() => {
    pendingSpeechRef.current = null;
    synthesis.stop();
    if (stateRef.current === 'speaking') {
      setControllerState('idle');
    }
  }, [setControllerState, synthesis]);

  const replayLastResponse = useCallback(() => {
    if (
      stateRef.current === 'listening' ||
      stateRef.current === 'processing' ||
      recognitionActiveRef.current
    ) {
      return;
    }

    const lastAssistant = [...transcript]
      .reverse()
      .find((entry) => entry.sender === 'assistant');

    if (!lastAssistant) {
      return;
    }

    speakOrShowNotice(lastAssistant.text, lastAssistant.language);
  }, [speakOrShowNotice, transcript]);

  const submitText = useCallback(
    (rawText: string): boolean => {
      if (stateRef.current === 'listening' || recognitionActiveRef.current) {
        recognitionActiveRef.current = false;
        pendingSpeechRef.current = null;
        recognition.cancelListening();
      }
      return processUserMessage(rawText, languageRef.current, 'typed', false);
    },
    [processUserMessage, recognition],
  );

  const changeLanguage = useCallback(
    (nextLanguage: SupportedLanguageCode) => {
      if (nextLanguage === languageRef.current) {
        return;
      }

      epochRef.current += 1;
      processingRef.current = false;
      recognitionActiveRef.current = false;
      pendingSpeechRef.current = null;
      recognition.cancelListening();
      synthesis.stop();
      setErrorMessage(null);
      setSynthesisNotice(null);
      setLanguage(nextLanguage);
      languageRef.current = nextLanguage;
      setControllerState('idle');
    },
    [recognition, setControllerState, synthesis],
  );

  const clearConversation = useCallback(() => {
    epochRef.current += 1;
    processingRef.current = false;
    recognitionActiveRef.current = false;
    pendingSpeechRef.current = null;
    recognition.cancelListening();
    synthesis.stop();
    setTranscript([]);
    setErrorMessage(null);
    setSynthesisNotice(null);
    setHasStarted(false);
    setControllerState('idle');
  }, [recognition, setControllerState, synthesis]);

  const dismissError = useCallback(() => {
    recognition.clearError();
    synthesis.clearError();
    setErrorMessage(null);
    setSynthesisNotice(null);
    if (stateRef.current === 'error') {
      setControllerState('idle');
    }
  }, [recognition, setControllerState, synthesis]);

  const lastAssistantMessage =
    [...transcript].reverse().find((entry) => entry.sender === 'assistant') ?? null;

  return {
    language,
    state,
    recognitionPhase: recognition.lifecyclePhase,
    isRecognitionActive: recognition.isActive,
    hasStarted,
    interimTranscript: recognition.interimTranscript,
    transcript,
    errorMessage,
    synthesisNotice,
    lastAssistantMessage,
    recognitionCapability: recognition.capability,
    diagnosticEvents: recognition.diagnosticEvents,
    synthesisSupported: synthesis.isSupported,
    synthesisVoices: synthesis.voices,
    voiceMatch: synthesis.voiceMatch,
    playbackStatus: synthesis.playbackStatus,
    lastSynthesisEvent: synthesis.lastDiagnosticEvent,
    changeLanguage,
    startVoiceTest,
    testSelectedVoice,
    startListening,
    stopListening,
    stopSpeaking,
    replayLastResponse,
    submitText,
    clearConversation,
    clearDiagnostics: recognition.clearDiagnostics,
    dismissError,
  };
}
