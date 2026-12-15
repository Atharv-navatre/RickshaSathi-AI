import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  matchVoiceForLanguage,
  useSpeechSynthesis,
} from '../useSpeechSynthesis';
import {
  clearMockSpeechApis,
  createMockVoice,
  installMockSpeechApis,
} from '../../test/speechMocks';

describe('useSpeechSynthesis', () => {
  afterEach(() => {
    clearMockSpeechApis();
  });

  it('matches exact language first, then base language, and never substitutes another language', () => {
    const hiVoice = createMockVoice('Hindi Voice', 'hi-IN');
    const enVoice = createMockVoice('English Voice', 'en-US');
    const mrBaseVoice = createMockVoice('Marathi Generic', 'mr');
    const mrExactVoice = createMockVoice('Marathi India', 'mr-IN');

    expect(matchVoiceForLanguage([hiVoice, enVoice], 'mr-IN')).toEqual({
      voice: null,
      matchType: 'none',
    });

    expect(matchVoiceForLanguage([hiVoice, mrBaseVoice], 'mr-IN')).toEqual({
      voice: mrBaseVoice,
      matchType: 'base',
    });

    expect(
      matchVoiceForLanguage([mrBaseVoice, mrExactVoice], 'mr-IN'),
    ).toEqual({
      voice: mrExactVoice,
      matchType: 'exact',
    });
  });

  it('communicates missing language voice instead of silently speaking in wrong language', () => {
    const { synthMock } = installMockSpeechApis({
      voices: [createMockVoice('English Voice', 'en-IN')],
    });

    const { result } = renderHook(() =>
      useSpeechSynthesis({ language: 'mr-IN' }),
    );

    let spoke = true;
    act(() => {
      spoke = result.current.speak('नमस्कार!');
    });

    expect(spoke).toBe(false);
    expect(result.current.playbackStatus).toBe('no-voice');
    expect(result.current.errorMessage).toContain('mr-IN');
    expect(synthMock.speak).not.toHaveBeenCalled();
  });

  it('speaks with matched voice, tracks lifecycle events, and stops on unmount', () => {
    const { synthMock, getLatestUtterance } = installMockSpeechApis();

    const { result, unmount } = renderHook(() =>
      useSpeechSynthesis({ language: 'mr-IN' }),
    );

    act(() => {
      expect(result.current.speak('नमस्कार!')).toBe(true);
    });

    expect(result.current.isSpeaking).toBe(true);
    expect(result.current.playbackStatus).toBe('speaking');
    expect(getLatestUtterance()?.lang).toBe('mr-IN');

    act(() => {
      const utt = getLatestUtterance();
      utt?.onend?.call(
        utt as unknown as SpeechSynthesisUtterance,
        new Event('end') as SpeechSynthesisEvent,
      );
    });

    expect(result.current.isSpeaking).toBe(false);
    expect(result.current.playbackStatus).toBe('completed');

    unmount();
    expect(synthMock.cancel).toHaveBeenCalled();
  });

  it('loads voices asynchronously via voiceschanged and handles synthesis errors', () => {
    const { synthMock, getLatestUtterance } = installMockSpeechApis({
      voices: [],
    });

    let voicesChangedCb: (() => void) | undefined;
    synthMock.addEventListener.mockImplementation(
      (event: string, cb: () => void) => {
        if (event === 'voiceschanged') {
          voicesChangedCb = cb;
        }
      },
    );

    const { result } = renderHook(() =>
      useSpeechSynthesis({ language: 'hi-IN' }),
    );

    expect(result.current.voiceMatch.matchType).toBe('none');

    // Simulate async voice pack load
    synthMock.getVoices.mockReturnValue([
      createMockVoice('Microsoft Hemant', 'hi-IN'),
    ]);
    act(() => {
      voicesChangedCb?.();
    });

    expect(result.current.voiceMatch.matchType).toBe('exact');

    act(() => {
      expect(result.current.speak('नमस्कार')).toBe(true);
    });

    act(() => {
      const utt = getLatestUtterance();
      utt?.onerror?.call(
        utt as unknown as SpeechSynthesisUtterance,
        new Event('error') as SpeechSynthesisErrorEvent,
      );
    });

    expect(result.current.isSpeaking).toBe(false);
    expect(result.current.playbackStatus).toBe('error');
    expect(result.current.lastDiagnosticEvent?.eventName).toBe('onerror');
  });
});
