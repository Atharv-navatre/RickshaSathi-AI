import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import { useVoiceController } from '../useVoiceController';
import {
  clearMockSpeechApis,
  installMockSpeechApis,
  MockSpeechRecognition,
} from '../../test/speechMocks';

describe('useVoiceController', () => {
  afterEach(() => {
    clearMockSpeechApis();
  });

  it('prevents recognition while speaking (overlap prevention)', () => {
    const { getLatestUtterance } = installMockSpeechApis();
    const { result } = renderHook(() => useVoiceController('mr-IN'));

    act(() => {
      result.current.startVoiceTest();
    });

    expect(result.current.state).toBe('speaking');
    expect(result.current.transcript).toHaveLength(1);
    expect(result.current.transcript[0]?.text).toBe(
      LANGUAGE_CONFIGS['mr-IN'].greeting,
    );

    // Attempt to start listening while assistant is still speaking
    act(() => {
      result.current.startListening();
    });

    expect(MockSpeechRecognition.instances).toHaveLength(0);
    expect(result.current.state).toBe('speaking');

    // Finish speech playback -> returns to idle
    act(() => {
      const utt = getLatestUtterance();
      utt?.onend?.call(
        utt as unknown as SpeechSynthesisUtterance,
        new Event('end') as SpeechSynthesisEvent,
      );
    });

    expect(result.current.state).toBe('idle');
  });

  it('switches language safely, stops active recognition, and preserves transcript', () => {
    const { synthMock } = installMockSpeechApis();
    const { result } = renderHook(() => useVoiceController('mr-IN'));

    act(() => {
      expect(result.current.submitText('माझ्या रिक्षाला धडक बसली')).toBe(true);
    });

    expect(result.current.transcript).toHaveLength(2);

    act(() => {
      result.current.changeLanguage('hi-IN');
    });

    expect(result.current.language).toBe('hi-IN');
    expect(result.current.state).toBe('idle');
    expect(result.current.transcript).toHaveLength(2);
    expect(synthMock.cancel).toHaveBeenCalled();
  });

  it('handles text fallback, rejects blank input, and recovers from speech errors', () => {
    const { getLatestRecognition } = installMockSpeechApis();
    const { result } = renderHook(() => useVoiceController('en-IN'));

    act(() => {
      expect(result.current.submitText('   ')).toBe(false);
    });
    expect(result.current.transcript).toHaveLength(0);

    // Trigger speech error
    act(() => {
      result.current.startListening();
    });
    act(() => {
      getLatestRecognition()?.emitError('not-allowed');
    });

    expect(result.current.state).toBe('error');
    expect(result.current.errorMessage).toBeTruthy();

    // Recover via text fallback
    act(() => {
      expect(result.current.submitText('A car hit my rickshaw')).toBe(true);
    });

    expect(result.current.errorMessage).toBeNull();
    expect(result.current.transcript).toHaveLength(2);
    expect(result.current.transcript[0]?.text).toBe('A car hit my rickshaw');
    expect(result.current.transcript[0]?.source).toBe('typed');
    expect(result.current.transcript[1]?.text).toBe(
      LANGUAGE_CONFIGS['en-IN'].acknowledgment,
    );
    expect(result.current.transcript[1]?.source).toBe('assistant');
  });

  it('waits for recognition onend before starting speech synthesis and blocks rapid mic clicks', () => {
    const { synthMock, getLatestRecognition } = installMockSpeechApis({
      deferStop: true,
    });
    const { result } = renderHook(() => useVoiceController('mr-IN'));

    act(() => {
      result.current.startListening();
      result.current.startListening();
      result.current.startListening();
    });

    // Rapid clicks must only spawn one recognition instance
    expect(MockSpeechRecognition.instances).toHaveLength(1);

    act(() => {
      getLatestRecognition()?.emitResult('माझ्या रिक्षाला धडक बसली', true);
    });

    // Recognition onend has not fired yet -> TTS must NOT have started
    expect(result.current.state).toBe('processing');
    expect(synthMock.speak).not.toHaveBeenCalled();
    expect(result.current.transcript[0]?.source).toBe('microphone');
    expect(result.current.transcript[0]?.language).toBe('mr-IN');

    // Now recognition onend fires -> TTS starts
    act(() => {
      getLatestRecognition()?.emitEnd();
    });

    expect(synthMock.speak).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe('speaking');
  });

  it('preserves each entry language when switching language mid-conversation', () => {
    installMockSpeechApis();
    const { result } = renderHook(() => useVoiceController('mr-IN'));

    act(() => {
      result.current.submitText('पहिला संदेश');
    });

    act(() => {
      result.current.changeLanguage('en-IN');
    });

    act(() => {
      result.current.submitText('Second message');
    });

    expect(result.current.transcript).toHaveLength(4);
    expect(result.current.transcript[0]?.language).toBe('mr-IN');
    expect(result.current.transcript[1]?.language).toBe('mr-IN');
    expect(result.current.transcript[2]?.language).toBe('en-IN');
    expect(result.current.transcript[3]?.language).toBe('en-IN');
  });
});
