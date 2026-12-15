import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAudioPlayback } from '../useAudioPlayback';

describe('useAudioPlayback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles autoplay restriction, manual playback, replay, and object URL cleanup', async () => {
    const createObjectURL = vi.fn(() => 'blob:mock-audio-url');
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;

    let playShouldReject = true;
    const pauseMock = vi.fn();

    class MockAudio {
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      currentTime = 0;
      pause = pauseMock;
      play = vi.fn(async () => {
        if (playShouldReject) {
          throw Object.assign(new Error('Autoplay blocked'), {
            name: 'NotAllowedError',
          });
        }
        this.onplay?.();
      });
    }
    (window as unknown as Record<string, unknown>).Audio = MockAudio;

    const { result, unmount } = renderHook(() => useAudioPlayback());

    await act(async () => {
      await result.current.playBase64Audio(
        window.btoa('fake-mp3'),
        'audio/mpeg',
      );
    });

    expect(result.current.isBlocked).toBe(true);
    expect(result.current.hasCachedAudio).toBe(true);

    playShouldReject = false;
    await act(async () => {
      await result.current.playManual();
    });

    expect(result.current.isPlaying).toBe(true);

    await act(async () => {
      await result.current.replay();
    });
    expect(createObjectURL).toHaveBeenCalledTimes(1);

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-audio-url');
  });
});
