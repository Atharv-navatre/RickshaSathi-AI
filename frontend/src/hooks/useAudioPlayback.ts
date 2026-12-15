import { useCallback, useEffect, useRef, useState } from 'react';

export type AudioPlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'blocked'
  | 'ended'
  | 'error';

export interface UseAudioPlaybackOptions {
  onPlaybackStart?: () => void;
  onPlaybackEnd?: () => void;
  onPlaybackBlocked?: () => void;
  onPlaybackError?: (message: string) => void;
}

export interface UseAudioPlaybackResult {
  status: AudioPlaybackStatus;
  isPlaying: boolean;
  isBlocked: boolean;
  hasCachedAudio: boolean;
  errorMessage: string | null;
  playBase64Audio: (base64: string, mimeType: string) => Promise<void>;
  playManual: () => Promise<void>;
  replay: () => Promise<void>;
  stop: () => void;
  clearAudio: () => void;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function useAudioPlayback(
  options?: UseAudioPlaybackOptions,
): UseAudioPlaybackResult {
  const [status, setStatus] = useState<AudioPlaybackStatus>('idle');
  const [hasCachedAudio, setHasCachedAudio] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const playbackEpochRef = useRef(0);
  const isMountedRef = useRef(true);
  const callbacksRef = useRef(options);

  useEffect(() => {
    callbacksRef.current = options;
  });

  const revokeCurrentUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setHasCachedAudio(false);
  }, []);

  const stopAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Ignore pause errors
      }
      audioRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    playbackEpochRef.current += 1;
    stopAudioElement();
    if (isMountedRef.current) {
      setStatus('idle');
    }
  }, [stopAudioElement]);

  const clearAudio = useCallback(() => {
    stop();
    revokeCurrentUrl();
    if (isMountedRef.current) {
      setErrorMessage(null);
    }
  }, [revokeCurrentUrl, stop]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playbackEpochRef.current += 1;
      stopAudioElement();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [stopAudioElement]);

  const startFromUrl = useCallback(
    async (url: string) => {
      playbackEpochRef.current += 1;
      const epoch = playbackEpochRef.current;
      stopAudioElement();
      setErrorMessage(null);
      setStatus('loading');

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onplay = () => {
        if (!isMountedRef.current || playbackEpochRef.current !== epoch) {
          return;
        }
        setStatus('playing');
        callbacksRef.current?.onPlaybackStart?.();
      };

      audio.onended = () => {
        if (!isMountedRef.current || playbackEpochRef.current !== epoch) {
          return;
        }
        setStatus('ended');
        callbacksRef.current?.onPlaybackEnd?.();
      };

      audio.onerror = () => {
        if (!isMountedRef.current || playbackEpochRef.current !== epoch) {
          return;
        }
        const msg = 'Audio playback failed.';
        setStatus('error');
        setErrorMessage(msg);
        callbacksRef.current?.onPlaybackError?.(msg);
      };

      try {
        await audio.play();
        if (isMountedRef.current && playbackEpochRef.current === epoch) {
          setStatus('playing');
        }
      } catch (err) {
        if (!isMountedRef.current || playbackEpochRef.current !== epoch) {
          return;
        }
        const domErr = err as { name?: string };
        if (domErr?.name === 'NotAllowedError') {
          setStatus('blocked');
          callbacksRef.current?.onPlaybackBlocked?.();
        } else {
          const msg = 'Unable to play generated audio.';
          setStatus('error');
          setErrorMessage(msg);
          callbacksRef.current?.onPlaybackError?.(msg);
        }
      }
    },
    [stopAudioElement],
  );

  const playBase64Audio = useCallback(
    async (base64: string, mimeType: string) => {
      stopAudioElement();
      revokeCurrentUrl();

      const blob = base64ToBlob(base64, mimeType);
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      setHasCachedAudio(true);

      await startFromUrl(url);
    },
    [revokeCurrentUrl, startFromUrl, stopAudioElement],
  );

  const playManual = useCallback(async () => {
    if (!objectUrlRef.current) {
      return;
    }
    await startFromUrl(objectUrlRef.current);
  }, [startFromUrl]);

  const replay = useCallback(async () => {
    if (!objectUrlRef.current) {
      return;
    }
    await startFromUrl(objectUrlRef.current);
  }, [startFromUrl]);

  return {
    status,
    isPlaying: status === 'playing' || status === 'loading',
    isBlocked: status === 'blocked',
    hasCachedAudio,
    errorMessage,
    playBase64Audio,
    playManual,
    replay,
    stop,
    clearAudio,
  };
}
