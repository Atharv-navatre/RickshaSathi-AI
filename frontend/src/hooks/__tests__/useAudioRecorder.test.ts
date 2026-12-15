import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  negotiateRecorderMimeType,
  useAudioRecorder,
} from '../useAudioRecorder';

describe('useAudioRecorder', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('negotiates supported MIME type and rejects recording while playback is active', async () => {
    const mockIsTypeSupported = vi.fn(
      (type: string) => type === 'audio/webm;codecs=opus',
    );
    (window as unknown as Record<string, unknown>).MediaRecorder = class {
      static isTypeSupported = mockIsTypeSupported;
    };

    expect(negotiateRecorderMimeType()).toBe('audio/webm;codecs=opus');

    const { result } = renderHook(() =>
      useAudioRecorder({ isPlaybackActive: true }),
    );

    let started = true;
    await act(async () => {
      started = await result.current.startRecording();
    });

    expect(started).toBe(false);
  });

  it('captures audio chunks, detects silent recording, and cleans up stream tracks', async () => {
    const stopTrack = vi.fn();
    const closeCtx = vi.fn().mockResolvedValue(undefined);
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
        enumerateDevices: vi.fn().mockResolvedValue([
          { kind: 'audioinput', deviceId: 'mic-1', label: 'Built-in Mic' },
        ]),
      },
    });

    class MockAudioContext {
      createMediaStreamSource = vi.fn(() => ({ connect: vi.fn() }));
      createAnalyser = vi.fn(() => ({
        fftSize: 256,
        frequencyBinCount: 4,
        getByteTimeDomainData: vi.fn((arr: Uint8Array) => {
          arr.fill(128); // 0% level -> silent
        }),
      }));
      close = closeCtx;
    }
    (window as unknown as Record<string, unknown>).AudioContext =
      MockAudioContext;

    class MockMediaRecorder {
      static instances: MockMediaRecorder[] = [];
      static isTypeSupported = () => true;
      state = 'inactive';
      mimeType = 'audio/webm';
      onstart: (() => void) | null = null;
      ondataavailable: ((ev: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor() {
        MockMediaRecorder.instances.push(this);
      }

      start() {
        this.state = 'recording';
        this.onstart?.();
      }

      stop() {
        this.state = 'inactive';
        this.ondataavailable?.({ data: new Blob(['tiny'], { type: 'audio/webm' }) });
        this.onstop?.();
      }
    }
    (window as unknown as Record<string, unknown>).MediaRecorder =
      MockMediaRecorder;

    const onRecordingComplete = vi.fn();
    const { result, unmount } = renderHook(() =>
      useAudioRecorder({ isPlaybackActive: false, onRecordingComplete }),
    );

    await act(async () => {
      expect(await result.current.startRecording()).toBe(true);
    });

    expect(result.current.isRecording).toBe(true);
    expect(result.current.audioDevices).toHaveLength(1);

    act(() => {
      MockMediaRecorder.instances[0]?.stop();
    });

    expect(onRecordingComplete).toHaveBeenCalledWith(
      expect.objectContaining({ isSilent: true, peakLevel: 0 }),
    );
    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(closeCtx).toHaveBeenCalledTimes(1);

    unmount();
  });
});
