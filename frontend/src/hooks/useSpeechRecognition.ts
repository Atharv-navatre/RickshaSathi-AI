import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  SpeechDiagnosticEvent,
  SpeechErrorInfo,
  SpeechRecognitionCapability,
  SpeechRecognitionConstructor,
  SpeechRecognitionErrorEventLike,
  SpeechRecognitionEventLike,
  SpeechRecognitionInstance,
  SpeechRecognitionLifecyclePhase,
} from '../types/speech';
import type { SupportedLanguageCode } from '../types/voice';
import {
  getLocalizedSpeechError,
  mapBrowserSpeechErrorCode,
} from '../utils/speechErrors';

const DEFAULT_MAX_LISTEN_MS = 20_000;
const MAX_DIAGNOSTIC_EVENTS = 40;

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

function getSpeechRecognitionConstructor(): {
  ctor: SpeechRecognitionConstructor | null;
  apiName: 'SpeechRecognition' | 'webkitSpeechRecognition' | null;
} {
  if (typeof window === 'undefined') {
    return { ctor: null, apiName: null };
  }
  const speechWin = window as SpeechWindow;
  if (typeof speechWin.SpeechRecognition === 'function') {
    return { ctor: speechWin.SpeechRecognition, apiName: 'SpeechRecognition' };
  }
  if (typeof speechWin.webkitSpeechRecognition === 'function') {
    return {
      ctor: speechWin.webkitSpeechRecognition,
      apiName: 'webkitSpeechRecognition',
    };
  }
  return { ctor: null, apiName: null };
}

export function detectSpeechRecognitionCapability(): SpeechRecognitionCapability {
  if (typeof window === 'undefined') {
    return { isSupported: false, isSecureContext: false, apiName: null };
  }
  const { ctor, apiName } = getSpeechRecognitionConstructor();
  const isSecureContext = window.isSecureContext !== false;
  return {
    isSupported: Boolean(ctor) && isSecureContext,
    isSecureContext,
    apiName,
  };
}

export interface UseSpeechRecognitionOptions {
  language: SupportedLanguageCode;
  maxDurationMs?: number;
  onInterimTranscript?: (transcript: string) => void;
  onFinalTranscript?: (transcript: string) => void;
  onError?: (error: SpeechErrorInfo) => void;
  onEnd?: () => void;
}

export interface UseSpeechRecognitionResult {
  capability: SpeechRecognitionCapability;
  isListening: boolean;
  isActive: boolean;
  lifecyclePhase: SpeechRecognitionLifecyclePhase;
  interimTranscript: string;
  error: SpeechErrorInfo | null;
  diagnosticEvents: readonly SpeechDiagnosticEvent[];
  startListening: (overrideLang?: SupportedLanguageCode) => boolean;
  stopListening: () => void;
  cancelListening: () => void;
  clearError: () => void;
  clearDiagnostics: () => void;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions,
): UseSpeechRecognitionResult {
  const { language, maxDurationMs = DEFAULT_MAX_LISTEN_MS } = options;

  const [capability] = useState<SpeechRecognitionCapability>(() =>
    detectSpeechRecognitionCapability(),
  );
  const [isListening, setIsListening] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [lifecyclePhase, setLifecyclePhase] =
    useState<SpeechRecognitionLifecyclePhase>('idle');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<SpeechErrorInfo | null>(null);
  const [diagnosticEvents, setDiagnosticEvents] = useState<
    SpeechDiagnosticEvent[]
  >([]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const sessionIdRef = useRef(0);
  const committedRef = useRef(false);
  const canceledRef = useRef(false);
  const hasErroredRef = useRef(false);
  const activeRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const callbacksRef = useRef(options);
  useEffect(() => {
    callbacksRef.current = options;
  });

  const recordEvent = useCallback(
    (
      sessionId: number,
      targetLang: string,
      eventName: SpeechDiagnosticEvent['eventName'],
      extra?: {
        errorCode?: string;
        isFinal?: boolean;
        resultCount?: number;
      },
    ) => {
      if (!isMountedRef.current) {
        return;
      }
      const entry: SpeechDiagnosticEvent = {
        id: `${sessionId}-${eventName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sessionId,
        language: targetLang,
        eventName,
        timestamp: new Date().toISOString(),
        ...extra,
      };
      setDiagnosticEvents((prev) =>
        [...prev, entry].slice(-MAX_DIAGNOSTIC_EVENTS),
      );
    },
    [],
  );

  const clearListenTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const detachAndAbortCurrent = useCallback(() => {
    clearListenTimer();
    activeRef.current = false;
    const active = recognitionRef.current;
    if (active) {
      active.onstart = null;
      active.onaudiostart = null;
      active.onsoundstart = null;
      active.onspeechstart = null;
      active.onresult = null;
      active.onspeechend = null;
      active.onsoundend = null;
      active.onaudioend = null;
      active.onerror = null;
      active.onend = null;
      try {
        active.abort();
      } catch {
        // Ignore browser abort errors when already stopped
      }
      recognitionRef.current = null;
    }
  }, [clearListenTimer]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      sessionIdRef.current += 1;
      detachAndAbortCurrent();
    };
  }, [detachAndAbortCurrent]);

  const stopListening = useCallback(() => {
    clearListenTimer();
    const active = recognitionRef.current;
    if (!active) {
      return;
    }
    try {
      active.stop();
    } catch {
      sessionIdRef.current += 1;
      detachAndAbortCurrent();
      if (isMountedRef.current) {
        setIsListening(false);
        setIsActive(false);
        setLifecyclePhase('idle');
        setInterimTranscript('');
      }
    }
  }, [clearListenTimer, detachAndAbortCurrent]);

  const cancelListening = useCallback(() => {
    canceledRef.current = true;
    sessionIdRef.current += 1;
    detachAndAbortCurrent();
    if (isMountedRef.current) {
      setIsListening(false);
      setIsActive(false);
      setLifecyclePhase('idle');
      setInterimTranscript('');
    }
  }, [detachAndAbortCurrent]);

  const clearError = useCallback(() => {
    setError(null);
    setLifecyclePhase((prev) => (prev === 'failed' ? 'idle' : prev));
  }, []);

  const clearDiagnostics = useCallback(() => {
    setDiagnosticEvents([]);
  }, []);

  const startListening = useCallback(
    (overrideLang?: SupportedLanguageCode): boolean => {
      const targetLang = overrideLang ?? language;
      const { ctor } = getSpeechRecognitionConstructor();

      if (
        !ctor ||
        (typeof window !== 'undefined' && window.isSecureContext === false)
      ) {
        const unsupportedErr = getLocalizedSpeechError('unsupported', targetLang);
        setError(unsupportedErr);
        setLifecyclePhase('failed');
        callbacksRef.current.onError?.(unsupportedErr);
        return false;
      }

      if (activeRef.current) {
        return false;
      }

      sessionIdRef.current += 1;
      const currentSessionId = sessionIdRef.current;
      detachAndAbortCurrent();

      committedRef.current = false;
      canceledRef.current = false;
      hasErroredRef.current = false;
      setError(null);
      setInterimTranscript('');

      recordEvent(currentSessionId, targetLang, 'start_requested');

      let instance: SpeechRecognitionInstance;
      try {
        instance = new ctor();
      } catch {
        const initErr = getLocalizedSpeechError('unexpected', targetLang);
        setError(initErr);
        setLifecyclePhase('failed');
        callbacksRef.current.onError?.(initErr);
        return false;
      }

      instance.lang = targetLang;
      instance.continuous = false;
      instance.interimResults = true;
      instance.maxAlternatives = 1;

      instance.onstart = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onstart');
        setIsListening(true);
        setLifecyclePhase((prev) =>
          prev === 'starting' ? 'waiting_for_speech' : prev,
        );
      };

      instance.onaudiostart = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onaudiostart');
        setIsListening(true);
        setLifecyclePhase((prev) =>
          prev === 'starting' ? 'waiting_for_speech' : prev,
        );
      };

      instance.onsoundstart = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onsoundstart');
      };

      instance.onspeechstart = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onspeechstart');
        setLifecyclePhase('speech_detected');
      };

      instance.onresult = (event: SpeechRecognitionEventLike) => {
        if (
          !isMountedRef.current ||
          sessionIdRef.current !== currentSessionId ||
          canceledRef.current
        ) {
          return;
        }

        let interimText = '';
        let finalText = '';

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (!result || result.length === 0) {
            continue;
          }
          const transcript = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += transcript;
          } else {
            interimText += transcript;
          }
        }

        const hasFinal = finalText.trim().length > 0;
        recordEvent(currentSessionId, targetLang, 'onresult', {
          isFinal: hasFinal,
          resultCount: event.results.length,
        });

        setLifecyclePhase(hasFinal ? 'processing' : 'speech_detected');

        const trimmedInterim = interimText.trim();
        setInterimTranscript(trimmedInterim);
        callbacksRef.current.onInterimTranscript?.(trimmedInterim);

        const trimmedFinal = finalText.trim();
        if (trimmedFinal.length > 0 && !committedRef.current) {
          committedRef.current = true;
          setInterimTranscript('');
          clearListenTimer();
          try {
            instance.stop();
          } catch {
            // Ignore if already stopping
          }
          callbacksRef.current.onFinalTranscript?.(trimmedFinal);
        }
      };

      instance.onspeechend = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onspeechend');
      };

      instance.onsoundend = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onsoundend');
      };

      instance.onaudioend = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onaudioend');
      };

      instance.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onerror', {
          errorCode: event.error,
        });
        clearListenTimer();
        hasErroredRef.current = true;
        activeRef.current = false;
        recognitionRef.current = null;
        setIsListening(false);
        setIsActive(false);
        setInterimTranscript('');

        if (canceledRef.current && event.error === 'aborted') {
          setLifecyclePhase('idle');
          return;
        }

        setLifecyclePhase('failed');
        const code = mapBrowserSpeechErrorCode(event.error);
        const mappedError = getLocalizedSpeechError(code, targetLang);
        setError(mappedError);
        callbacksRef.current.onError?.(mappedError);
      };

      instance.onend = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSessionId) {
          return;
        }
        recordEvent(currentSessionId, targetLang, 'onend');
        clearListenTimer();
        activeRef.current = false;
        recognitionRef.current = null;
        setIsListening(false);
        setIsActive(false);
        setInterimTranscript('');

        if (hasErroredRef.current) {
          // Do not overwrite failed state or emit onEnd after onerror
          return;
        }

        setLifecyclePhase(committedRef.current ? 'completed' : 'idle');
        callbacksRef.current.onEnd?.();
      };

      recognitionRef.current = instance;
      activeRef.current = true;
      setIsActive(true);
      setIsListening(false);
      setLifecyclePhase('starting');

      try {
        instance.start();
        timerRef.current = window.setTimeout(() => {
          if (sessionIdRef.current === currentSessionId && activeRef.current) {
            stopListening();
          }
        }, maxDurationMs);
        return true;
      } catch {
        activeRef.current = false;
        recognitionRef.current = null;
        setIsActive(false);
        setIsListening(false);
        setLifecyclePhase('failed');
        const startErr = getLocalizedSpeechError('unexpected', targetLang);
        setError(startErr);
        callbacksRef.current.onError?.(startErr);
        return false;
      }
    },
    [
      clearListenTimer,
      detachAndAbortCurrent,
      language,
      maxDurationMs,
      recordEvent,
      stopListening,
    ],
  );

  return {
    capability,
    isListening,
    isActive,
    lifecyclePhase,
    interimTranscript,
    error,
    diagnosticEvents,
    startListening,
    stopListening,
    cancelListening,
    clearError,
    clearDiagnostics,
  };
}
