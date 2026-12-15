import { useCallback, useEffect, useRef, useState } from 'react';

const MAX_DIAGNOSTIC_MS = 8_000;
const ACTIVITY_THRESHOLD = 2;

export interface MicDiagnosticState {
  isApiAvailable: boolean;
  isTesting: boolean;
  streamOpened: boolean;
  audioActivityDetected: boolean;
  currentLevel: number;
  peakLevel: number;
  errorMessage: string | null;
}

export interface UseMicDiagnosticsResult extends MicDiagnosticState {
  startDiagnosticTest: () => Promise<void>;
  stopDiagnosticTest: () => void;
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window & { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export function useMicDiagnostics(
  isRecognitionActive: boolean,
): UseMicDiagnosticsResult {
  const [isApiAvailable] = useState<boolean>(
    () =>
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia),
  );
  const [isTesting, setIsTesting] = useState(false);
  const [streamOpened, setStreamOpened] = useState(false);
  const [audioActivityDetected, setAudioActivityDetected] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [peakLevel, setPeakLevel] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const testRunIdRef = useRef(0);
  const isMountedRef = useRef(true);

  const cleanupResources = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  }, []);

  const stopDiagnosticTest = useCallback(() => {
    testRunIdRef.current += 1;
    cleanupResources();
    if (isMountedRef.current) {
      setIsTesting(false);
      setCurrentLevel(0);
    }
  }, [cleanupResources]);

  useEffect(() => {
    if (isRecognitionActive && isTesting) {
      stopDiagnosticTest();
    }
  }, [isRecognitionActive, isTesting, stopDiagnosticTest]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      testRunIdRef.current += 1;
      cleanupResources();
    };
  }, [cleanupResources]);

  const startDiagnosticTest = useCallback(async () => {
    if (isRecognitionActive) {
      setErrorMessage(
        'Cannot run microphone diagnostics while speech recognition is active.',
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage('navigator.mediaDevices.getUserMedia is unavailable.');
      return;
    }

    testRunIdRef.current += 1;
    const runId = testRunIdRef.current;
    cleanupResources();

    setErrorMessage(null);
    setStreamOpened(false);
    setAudioActivityDetected(false);
    setCurrentLevel(0);
    setPeakLevel(0);
    setIsTesting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isMountedRef.current || testRunIdRef.current !== runId) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return;
      }

      streamRef.current = stream;
      setStreamOpened(true);

      const AudioCtx = getAudioContextConstructor();
      if (!AudioCtx) {
        setErrorMessage(
          'Audio stream opened, but Web Audio API (AudioContext) is unavailable to measure input level.',
        );
        timerRef.current = window.setTimeout(() => {
          if (testRunIdRef.current === runId) {
            stopDiagnosticTest();
          }
        }, 3000);
        return;
      }

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const sampleLevel = () => {
        if (!isMountedRef.current || testRunIdRef.current !== runId) {
          return;
        }
        analyser.getByteTimeDomainData(dataArray);
        let sumSquares = 0;
        for (let i = 0; i < dataArray.length; i += 1) {
          const sample = ((dataArray[i] ?? 128) - 128) / 128;
          sumSquares += sample * sample;
        }
        const rms = Math.sqrt(sumSquares / dataArray.length);
        const normalized = Math.min(100, Math.round(rms * 250));

        setCurrentLevel(normalized);
        if (normalized > ACTIVITY_THRESHOLD) {
          setAudioActivityDetected(true);
        }
        setPeakLevel((prev) => (normalized > prev ? normalized : prev));

        rafRef.current = window.requestAnimationFrame(sampleLevel);
      };

      rafRef.current = window.requestAnimationFrame(sampleLevel);
      timerRef.current = window.setTimeout(() => {
        if (testRunIdRef.current === runId) {
          stopDiagnosticTest();
        }
      }, MAX_DIAGNOSTIC_MS);
    } catch (err) {
      if (!isMountedRef.current || testRunIdRef.current !== runId) {
        return;
      }
      cleanupResources();
      setIsTesting(false);
      setStreamOpened(false);

      const domErr = err as { name?: string; message?: string };
      if (domErr?.name === 'NotAllowedError') {
        setErrorMessage('Microphone permission denied by user or browser.');
      } else if (domErr?.name === 'NotFoundError') {
        setErrorMessage('No microphone input device was found.');
      } else {
        setErrorMessage(
          domErr?.message || 'Failed to open microphone audio stream.',
        );
      }
    }
  }, [cleanupResources, isRecognitionActive, stopDiagnosticTest]);

  return {
    isApiAvailable,
    isTesting,
    streamOpened,
    audioActivityDetected,
    currentLevel,
    peakLevel,
    errorMessage,
    startDiagnosticTest,
    stopDiagnosticTest,
  };
}
