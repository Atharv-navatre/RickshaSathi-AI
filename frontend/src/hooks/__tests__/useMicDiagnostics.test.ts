import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMicDiagnostics } from '../useMicDiagnostics';

describe('useMicDiagnostics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens stream, cleans up tracks and AudioContext on stop and unmount', async () => {
    const stopTrack = vi.fn();
    const closeCtx = vi.fn().mockResolvedValue(undefined);
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
      },
    });

    class MockAudioContext {
      createMediaStreamSource = vi.fn(() => ({ connect: vi.fn() }));
      createAnalyser = vi.fn(() => ({
        fftSize: 256,
        frequencyBinCount: 4,
        getByteTimeDomainData: vi.fn((arr: Uint8Array) => {
          arr.fill(150);
        }),
      }));
      close = closeCtx;
    }

    (window as unknown as Record<string, unknown>).AudioContext =
      MockAudioContext;

    const { result, unmount } = renderHook(() => useMicDiagnostics(false));

    await act(async () => {
      await result.current.startDiagnosticTest();
    });

    expect(result.current.streamOpened).toBe(true);
    expect(result.current.isTesting).toBe(true);

    act(() => {
      result.current.stopDiagnosticTest();
    });

    expect(stopTrack).toHaveBeenCalledTimes(1);
    expect(closeCtx).toHaveBeenCalledTimes(1);
    expect(result.current.isTesting).toBe(false);

    unmount();
  });
});
