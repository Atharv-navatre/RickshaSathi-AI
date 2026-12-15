import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGE_CONFIGS } from '../config/languages';
import type { SupportedLanguageCode, VoiceMatchResult } from '../types/voice';

export type SynthesisPlaybackStatus =
  | 'idle'
  | 'speaking'
  | 'completed'
  | 'unavailable'
  | 'no-voice'
  | 'error';

export interface SynthesisDiagnosticEvent {
  eventName: 'onstart' | 'onend' | 'onerror';
  language: SupportedLanguageCode;
  voiceName: string | null;
  timestamp: string;
}

const INDIAN_SPEECH_RATE = 0.95;

/**
 * Matches a browser SpeechSynthesisVoice for the requested language.
 * Prefers exact match (e.g. mr-IN), then base language (e.g. mr).
 * Never substitutes a different language (such as Hindi or English for Marathi).
 */
export function matchVoiceForLanguage(
  voices: readonly SpeechSynthesisVoice[],
  language: SupportedLanguageCode,
): VoiceMatchResult {
  const normalizedTarget = language.toLowerCase();
  const baseTarget = normalizedTarget.split('-')[0] ?? normalizedTarget;

  const exactMatch = voices.find(
    (voice) => voice.lang.toLowerCase() === normalizedTarget,
  );
  if (exactMatch) {
    return { voice: exactMatch, matchType: 'exact' };
  }

  const baseMatch = voices.find((voice) => {
    const voiceBase = voice.lang.toLowerCase().split('-')[0];
    return voiceBase === baseTarget;
  });
  if (baseMatch) {
    return { voice: baseMatch, matchType: 'base' };
  }

  return { voice: null, matchType: 'none' };
}

export function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export interface UseSpeechSynthesisOptions {
  language: SupportedLanguageCode;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface UseSpeechSynthesisResult {
  isSupported: boolean;
  isSpeaking: boolean;
  isSpeakingRef: { readonly current: boolean };
  voices: readonly SpeechSynthesisVoice[];
  voiceMatch: VoiceMatchResult;
  playbackStatus: SynthesisPlaybackStatus;
  errorMessage: string | null;
  lastDiagnosticEvent: SynthesisDiagnosticEvent | null;
  speak: (text: string, overrideLang?: SupportedLanguageCode) => boolean;
  stop: () => void;
  replay: () => boolean;
  clearError: () => void;
}

export function useSpeechSynthesis(
  options: UseSpeechSynthesisOptions,
): UseSpeechSynthesisResult {
  const { language } = options;

  const [isSupported] = useState<boolean>(() => isSpeechSynthesisAvailable());
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => {
    if (!isSpeechSynthesisAvailable()) {
      return [];
    }
    return window.speechSynthesis.getVoices();
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [playbackStatus, setPlaybackStatus] =
    useState<SynthesisPlaybackStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastDiagnosticEvent, setLastDiagnosticEvent] =
    useState<SynthesisDiagnosticEvent | null>(null);

  const isSpeakingRef = useRef(false);
  const utteranceIdRef = useRef(0);
  const lastSpokenRef = useRef<{
    text: string;
    language: SupportedLanguageCode;
  } | null>(null);
  const isMountedRef = useRef(true);
  const callbacksRef = useRef(options);

  useEffect(() => {
    callbacksRef.current = options;
  });

  useEffect(() => {
    if (!isSupported) {
      return;
    }

    const updateVoices = () => {
      if (isMountedRef.current) {
        setVoices(window.speechSynthesis.getVoices());
      }
    };

    updateVoices();
    const synth = window.speechSynthesis;
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', updateVoices);
      return () => {
        synth.removeEventListener('voiceschanged', updateVoices);
      };
    }

    synth.onvoiceschanged = updateVoices;
    return () => {
      synth.onvoiceschanged = null;
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    utteranceIdRef.current += 1;
    isSpeakingRef.current = false;
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel errors
      }
    }
    if (isMountedRef.current) {
      setIsSpeaking(false);
      setPlaybackStatus('idle');
    }
  }, [isSupported]);

  useEffect(() => {
    stop();
  }, [language, stop]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      utteranceIdRef.current += 1;
      isSpeakingRef.current = false;
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore unmount cancel errors
        }
      }
    };
  }, [isSupported]);

  const voiceMatch = useMemo(
    () => matchVoiceForLanguage(voices, language),
    [voices, language],
  );

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  const speak = useCallback(
    (text: string, overrideLang?: SupportedLanguageCode): boolean => {
      const trimmed = text.trim();
      if (!trimmed) {
        return false;
      }

      const targetLang = overrideLang ?? language;
      lastSpokenRef.current = { text: trimmed, language: targetLang };

      if (!isSupported) {
        const msg = LANGUAGE_CONFIGS[targetLang].errors.synthesisUnavailable;
        isSpeakingRef.current = false;
        setPlaybackStatus('unavailable');
        setErrorMessage(msg);
        callbacksRef.current.onError?.(msg);
        return false;
      }

      const currentVoices = window.speechSynthesis.getVoices();
      const effectiveVoices = currentVoices.length > 0 ? currentVoices : voices;
      const match = matchVoiceForLanguage(effectiveVoices, targetLang);

      if (match.matchType === 'none' || !match.voice) {
        const msg = LANGUAGE_CONFIGS[targetLang].errors.noMatchingVoice;
        isSpeakingRef.current = false;
        setPlaybackStatus('no-voice');
        setErrorMessage(msg);
        callbacksRef.current.onError?.(msg);
        return false;
      }

      utteranceIdRef.current += 1;
      const currentUtteranceId = utteranceIdRef.current;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors before speaking
      }

      const utterance = new window.SpeechSynthesisUtterance(trimmed);
      utterance.lang = targetLang;
      utterance.voice = match.voice;
      utterance.rate = INDIAN_SPEECH_RATE;
      utterance.pitch = 1;

      const matchedVoiceName = match.voice.name;

      setErrorMessage(null);
      setPlaybackStatus('speaking');
      isSpeakingRef.current = true;
      setIsSpeaking(true);

      utterance.onstart = () => {
        if (!isMountedRef.current || utteranceIdRef.current !== currentUtteranceId) {
          return;
        }
        isSpeakingRef.current = true;
        setIsSpeaking(true);
        setPlaybackStatus('speaking');
        setLastDiagnosticEvent({
          eventName: 'onstart',
          language: targetLang,
          voiceName: matchedVoiceName,
          timestamp: new Date().toISOString(),
        });
        callbacksRef.current.onStart?.();
      };

      utterance.onend = () => {
        if (!isMountedRef.current || utteranceIdRef.current !== currentUtteranceId) {
          return;
        }
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setPlaybackStatus('completed');
        setLastDiagnosticEvent({
          eventName: 'onend',
          language: targetLang,
          voiceName: matchedVoiceName,
          timestamp: new Date().toISOString(),
        });
        callbacksRef.current.onEnd?.();
      };

      utterance.onerror = () => {
        if (!isMountedRef.current || utteranceIdRef.current !== currentUtteranceId) {
          return;
        }
        const msg = LANGUAGE_CONFIGS[targetLang].errors.synthesisFailed;
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setPlaybackStatus('error');
        setErrorMessage(msg);
        setLastDiagnosticEvent({
          eventName: 'onerror',
          language: targetLang,
          voiceName: matchedVoiceName,
          timestamp: new Date().toISOString(),
        });
        callbacksRef.current.onError?.(msg);
      };

      try {
        window.speechSynthesis.speak(utterance);
        return true;
      } catch {
        const msg = LANGUAGE_CONFIGS[targetLang].errors.synthesisFailed;
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        setPlaybackStatus('error');
        setErrorMessage(msg);
        callbacksRef.current.onError?.(msg);
        return false;
      }
    },
    [isSupported, language, voices],
  );

  const replay = useCallback((): boolean => {
    if (!lastSpokenRef.current) {
      return false;
    }
    return speak(lastSpokenRef.current.text, lastSpokenRef.current.language);
  }, [speak]);

  return {
    isSupported,
    isSpeaking,
    isSpeakingRef,
    voices,
    voiceMatch,
    playbackStatus,
    errorMessage,
    lastDiagnosticEvent,
    speak,
    stop,
    replay,
    clearError,
  };
}
