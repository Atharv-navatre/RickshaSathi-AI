import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  detectSpeechRecognitionCapability,
  useSpeechRecognition,
} from '../useSpeechRecognition';
import {
  clearMockSpeechApis,
  installMockSpeechApis,
  MockSpeechRecognition,
} from '../../test/speechMocks';

describe('useSpeechRecognition', () => {
  afterEach(() => {
    clearMockSpeechApis();
    vi.useRealTimers();
  });

  it('detects SpeechRecognition, webkitSpeechRecognition, and insecure contexts', () => {
    clearMockSpeechApis();
    expect(detectSpeechRecognitionCapability()).toEqual({
      isSupported: false,
      isSecureContext: true,
      apiName: null,
    });

    installMockSpeechApis({ useWebkit: true });
    expect(detectSpeechRecognitionCapability()).toEqual({
      isSupported: true,
      isSecureContext: true,
      apiName: 'webkitSpeechRecognition',
    });

    installMockSpeechApis({ useWebkit: false, secureContext: false });
    expect(detectSpeechRecognitionCapability()).toEqual({
      isSupported: false,
      isSecureContext: false,
      apiName: 'SpeechRecognition',
    });
  });

  it('handles unsupported browser gracefully without throwing', () => {
    clearMockSpeechApis();
    const onError = vi.fn();

    const { result } = renderHook(() =>
      useSpeechRecognition({ language: 'mr-IN', onError }),
    );

    let started = true;
    act(() => {
      started = result.current.startListening();
    });

    expect(started).toBe(false);
    expect(result.current.capability.isSupported).toBe(false);
    expect(result.current.error?.code).toBe('unsupported');
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('starts, emits interim and final transcripts, prevents duplicates, and stops', () => {
    const { getLatestRecognition } = installMockSpeechApis();
    const onInterimTranscript = vi.fn();
    const onFinalTranscript = vi.fn();

    const { result } = renderHook(() =>
      useSpeechRecognition({
        language: 'mr-IN',
        onInterimTranscript,
        onFinalTranscript,
      }),
    );

    act(() => {
      expect(result.current.startListening()).toBe(true);
    });

    const instance = getLatestRecognition();
    expect(instance).toBeDefined();
    expect(instance?.lang).toBe('mr-IN');
    expect(result.current.isListening).toBe(true);

    act(() => {
      instance?.emitResult('माझ्या रिक्षाला', false);
    });
    expect(result.current.interimTranscript).toBe('माझ्या रिक्षाला');
    expect(onInterimTranscript).toHaveBeenCalledWith('माझ्या रिक्षाला');

    act(() => {
      instance?.emitResult('माझ्या रिक्षाला धडक बसली', true);
      instance?.emitResult('माझ्या रिक्षाला धडक बसली', true);
    });
    expect(onFinalTranscript).toHaveBeenCalledTimes(1);
    expect(onFinalTranscript).toHaveBeenCalledWith('माझ्या रिक्षाला धडक बसली');
    expect(result.current.isListening).toBe(false);
  });

  it('maps microphone permission denial to actionable localized error', () => {
    const { getLatestRecognition } = installMockSpeechApis();
    const onError = vi.fn();

    const { result } = renderHook(() =>
      useSpeechRecognition({ language: 'hi-IN', onError }),
    );

    act(() => {
      result.current.startListening();
    });

    act(() => {
      getLatestRecognition()?.emitError('not-allowed');
    });

    expect(result.current.isListening).toBe(false);
    expect(result.current.error?.code).toBe('permission-denied');
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'permission-denied' }),
    );
  });

  it('ignores stale events from previous sessions and cleans up on unmount', () => {
    installMockSpeechApis();
    const onFinalTranscript = vi.fn();

    const { result, unmount } = renderHook(() =>
      useSpeechRecognition({ language: 'en-IN', onFinalTranscript }),
    );

    act(() => {
      result.current.startListening();
    });
    const firstInstance = MockSpeechRecognition.instances[0];

    act(() => {
      result.current.cancelListening();
    });

    act(() => {
      firstInstance?.emitResult('stale transcript', true);
    });
    expect(onFinalTranscript).not.toHaveBeenCalled();

    act(() => {
      result.current.startListening();
    });
    const secondInstance = MockSpeechRecognition.instances[1];

    unmount();
    expect(secondInstance?.abortCalls).toBeGreaterThanOrEqual(1);
    act(() => {
      secondInstance?.emitResult('after unmount', true);
    });
    expect(onFinalTranscript).not.toHaveBeenCalled();
  });

  it('tracks delayed recognition start and diagnostic lifecycle events without logging transcripts', () => {
    const { getLatestRecognition } = installMockSpeechApis({ deferStart: true });
    const { result } = renderHook(() =>
      useSpeechRecognition({ language: 'mr-IN' }),
    );

    act(() => {
      expect(result.current.startListening()).toBe(true);
    });

    // Before onstart fires, isListening must be false and phase must be 'starting'
    expect(result.current.isActive).toBe(true);
    expect(result.current.isListening).toBe(false);
    expect(result.current.lifecyclePhase).toBe('starting');

    act(() => {
      const instance = getLatestRecognition();
      instance?.onstart?.call(instance, new Event('start'));
      instance?.onspeechstart?.call(instance, new Event('speechstart'));
      instance?.emitResult('गुप्त मजकूर', true);
    });

    expect(result.current.lifecyclePhase).toBe('completed');
    const eventNames = result.current.diagnosticEvents.map((e) => e.eventName);
    expect(eventNames).toEqual([
      'start_requested',
      'onstart',
      'onspeechstart',
      'onresult',
      'onend',
    ]);
    expect(JSON.stringify(result.current.diagnosticEvents)).not.toContain(
      'गुप्त मजकूर',
    );
  });

  it('preserves failed phase when no-speech error is followed by onend', () => {
    const { getLatestRecognition } = installMockSpeechApis();
    const onEnd = vi.fn();
    const { result } = renderHook(() =>
      useSpeechRecognition({ language: 'mr-IN', onEnd }),
    );

    act(() => {
      result.current.startListening();
    });

    act(() => {
      const instance = getLatestRecognition();
      instance?.emitError('no-speech');
      instance?.emitEnd();
    });

    expect(result.current.lifecyclePhase).toBe('failed');
    expect(result.current.error?.code).toBe('no-speech');
    expect(onEnd).not.toHaveBeenCalled();
  });
});
