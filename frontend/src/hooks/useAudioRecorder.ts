import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguageCode } from '../types/voice';

const MAX_RECORDING_MS = 20_000;
const MIN_SPEECH_PEAK_LEVEL = 2;
const MIN_VALID_BLOB_BYTES = 256;

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
] as const;

export const SILENT_MIC_MESSAGES: Record<SupportedLanguageCode, string> = {
  'mr-IN':
    'तुमचा आवाज ऐकू येत नाही. कृपया मायक्रोफोन तपासा किंवा दुसरा मायक्रोफोन निवडा. तुम्ही खाली टाइपही करू शकता.',
  'hi-IN':
    'आपकी आवाज़ सुनाई नहीं दे रही है। कृपया माइक्रोफोन जांचें या दूसरा माइक्रोफोन चुनें। आप नीचे टाइप भी कर सकते हैं।',
  'en-IN':
    'No microphone audio was detected. Please check your microphone, select another input device, or type below.',
};

export function negotiateRecorderMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') {
    return null;
  }
  if (typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'audio/webm';
  }
  for (const candidate of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return '';
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as Window & { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

export interface RecordedAudioResult {
  blob: Blob;
  mimeType: string;
  durationMs: number;
  peakLevel: number;
  samplesReceived: boolean;
  isSilent: boolean;
}

export interface UseAudioRecorderOptions {
  isPlaybackActive: boolean;
  maxDurationMs?: number;
  onRecordingComplete?: (result: RecordedAudioResult) => void;
  onError?: (message: string) => void;
}

export interface UseAudioRecorderResult {
  isSupported: boolean;
  isRequestingPermission: boolean;
  isRecording: boolean;
  permissionGranted: boolean;
  audioDevices: readonly MediaDeviceInfo[];
  selectedDeviceId: string;
  setSelectedDeviceId: (deviceId: string) => void;
  inputLevel: number;
  peakLevel: number;
  elapsedMs: number;
  samplesReceived: boolean;
  errorMessage: string | null;
  startRecording: () => Promise<boolean>;
  stopRecording: () => void;
  cancelRecording: () => void;
  refreshDevices: () => Promise<void>;
  clearError: () => void;
}

export function useAudioRecorder(
  options: UseAudioRecorderOptions,
): UseAudioRecorderResult {
  const { isPlaybackActive, maxDurationMs = MAX_RECORDING_MS } = options;

  const [isSupported] = useState<boolean>(
    () =>
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined',
  );
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [inputLevel, setInputLevel] = useState(0);
  const [peakLevel, setPeakLevel] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [samplesReceived, setSamplesReceived] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const durationTimerRef = useRef<number | null>(null);
  const maxTimerRef = useRef<number | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startedAtRef = useRef(0);
  const peakLevelRef = useRef(0);
  const samplesReceivedRef = useRef(false);
  const canceledRef = useRef(false);
  const sessionIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const callbacksRef = useRef(options);

  useEffect(() => {
    callbacksRef.current = options;
  });

  const cleanupMedia = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (durationTimerRef.current !== null) {
      window.clearInterval(durationTimerRef.current);
      durationTimerRef.current = null;
    }
    if (maxTimerRef.current !== null) {
      window.clearTimeout(maxTimerRef.current);
      maxTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      sessionIdRef.current += 1;
      canceledRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      recorderRef.current = null;
      cleanupMedia();
    };
  }, [cleanupMedia]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === 'audioinput');
      if (isMountedRef.current) {
        setAudioDevices(inputs);
        if (
          inputs.length > 0 &&
          (!selectedDeviceId ||
            !inputs.some((d) => d.deviceId === selectedDeviceId))
        ) {
          setSelectedDeviceId(inputs[0]?.deviceId ?? '');
        }
      }
    } catch {
      // Ignore enumerateDevices errors
    }
  }, [selectedDeviceId]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        cleanupMedia();
        if (isMountedRef.current) {
          setIsRecording(false);
          setInputLevel(0);
        }
      }
    }
  }, [cleanupMedia]);

  const cancelRecording = useCallback(() => {
    canceledRef.current = true;
    sessionIdRef.current += 1;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore stop error during cancel
      }
    }
    recorderRef.current = null;
    chunksRef.current = [];
    cleanupMedia();
    if (isMountedRef.current) {
      setIsRequestingPermission(false);
      setIsRecording(false);
      setInputLevel(0);
      setElapsedMs(0);
    }
  }, [cleanupMedia]);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  const startRecording = useCallback(async (): Promise<boolean> => {
    if (isPlaybackActive || isRecording || isRequestingPermission) {
      return false;
    }
    if (!isSupported) {
      const msg = 'Audio recording (MediaRecorder) is not supported in this browser.';
      setErrorMessage(msg);
      callbacksRef.current.onError?.(msg);
      return false;
    }

    sessionIdRef.current += 1;
    const currentSession = sessionIdRef.current;
    canceledRef.current = false;
    chunksRef.current = [];
    peakLevelRef.current = 0;
    samplesReceivedRef.current = false;
    setErrorMessage(null);
    setInputLevel(0);
    setPeakLevel(0);
    setElapsedMs(0);
    setSamplesReceived(false);
    setIsRequestingPermission(true);

    try {
      const constraints: MediaStreamConstraints = {
        audio: selectedDeviceId
          ? { deviceId: { exact: selectedDeviceId } }
          : true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
        return false;
      }

      streamRef.current = stream;
      setPermissionGranted(true);
      setIsRequestingPermission(false);
      void refreshDevices();

      const negotiatedMime = negotiateRecorderMimeType();
      const recorderOptions: MediaRecorderOptions = negotiatedMime
        ? { mimeType: negotiatedMime }
        : {};
      const recorder = new MediaRecorder(stream, recorderOptions);
      recorderRef.current = recorder;

      // Setup Web Audio level meter
      const AudioCtx = getAudioContextCtor();
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const sample = () => {
          if (
            !isMountedRef.current ||
            sessionIdRef.current !== currentSession
          ) {
            return;
          }
          analyser.getByteTimeDomainData(dataArray);
          let sumSquares = 0;
          let nonCenter = false;
          for (let i = 0; i < dataArray.length; i += 1) {
            const val = dataArray[i] ?? 128;
            if (val !== 128) {
              nonCenter = true;
            }
            const norm = (val - 128) / 128;
            sumSquares += norm * norm;
          }
          if (nonCenter && !samplesReceivedRef.current) {
            samplesReceivedRef.current = true;
            setSamplesReceived(true);
          }
          const rms = Math.sqrt(sumSquares / dataArray.length);
          const level = Math.min(100, Math.round(rms * 250));
          setInputLevel(level);
          if (level > peakLevelRef.current) {
            peakLevelRef.current = level;
            setPeakLevel(level);
          }
          rafRef.current = window.requestAnimationFrame(sample);
        };
        rafRef.current = window.requestAnimationFrame(sample);
      }

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstart = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return;
        }
        startedAtRef.current = Date.now();
        setIsRecording(true);
        durationTimerRef.current = window.setInterval(() => {
          if (isMountedRef.current) {
            setElapsedMs(Date.now() - startedAtRef.current);
          }
        }, 200);
        maxTimerRef.current = window.setTimeout(() => {
          if (sessionIdRef.current === currentSession) {
            stopRecording();
          }
        }, maxDurationMs);
      };

      recorder.onerror = () => {
        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return;
        }
        cleanupMedia();
        recorderRef.current = null;
        setIsRecording(false);
        const msg = 'Audio recording failed in the browser.';
        setErrorMessage(msg);
        callbacksRef.current.onError?.(msg);
      };

      recorder.onstop = () => {
        const finalMime =
          recorder.mimeType || negotiatedMime || 'audio/webm';
        const durationMs = Math.max(0, Date.now() - startedAtRef.current);
        const capturedPeak = peakLevelRef.current;
        const capturedSamples = samplesReceivedRef.current;
        const chunks = [...chunksRef.current];

        cleanupMedia();
        recorderRef.current = null;
        chunksRef.current = [];

        if (!isMountedRef.current || sessionIdRef.current !== currentSession) {
          return;
        }

        setIsRecording(false);
        setInputLevel(0);

        if (canceledRef.current) {
          return;
        }

        const blob = new Blob(chunks, { type: finalMime });
        const isSilent =
          blob.size < MIN_VALID_BLOB_BYTES ||
          capturedPeak < MIN_SPEECH_PEAK_LEVEL;

        callbacksRef.current.onRecordingComplete?.({
          blob,
          mimeType: finalMime,
          durationMs,
          peakLevel: capturedPeak,
          samplesReceived: capturedSamples,
          isSilent,
        });
      };

      recorder.start(250);
      return true;
    } catch (err) {
      cleanupMedia();
      setIsRequestingPermission(false);
      setIsRecording(false);

      const domErr = err as { name?: string; message?: string };
      let msg = domErr?.message || 'Unable to access microphone.';
      if (domErr?.name === 'NotAllowedError') {
        msg = 'Microphone permission was denied. Allow access or type below.';
      } else if (domErr?.name === 'NotFoundError') {
        msg = 'No microphone input device was found.';
      }
      setErrorMessage(msg);
      callbacksRef.current.onError?.(msg);
      return false;
    }
  }, [
    cleanupMedia,
    isPlaybackActive,
    isRecording,
    isRequestingPermission,
    isSupported,
    maxDurationMs,
    refreshDevices,
    selectedDeviceId,
    stopRecording,
  ]);

  return {
    isSupported,
    isRequestingPermission,
    isRecording,
    permissionGranted,
    audioDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    inputLevel,
    peakLevel,
    elapsedMs,
    samplesReceived,
    errorMessage,
    startRecording,
    stopRecording,
    cancelRecording,
    refreshDevices,
    clearError,
  };
}
