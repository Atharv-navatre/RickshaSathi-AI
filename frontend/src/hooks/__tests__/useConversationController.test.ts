import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '../../services/apiClient';
import { useConversationController } from '../useConversationController';

describe('useConversationController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs text-to-AI-to-audio flow and supports TTS-only retry on synthesis failure', async () => {
    vi.spyOn(apiClient, 'createConversation').mockResolvedValue({
      sessionId: 'sess-1',
      language: 'mr-IN',
      greeting: 'नमस्कार!',
      conversationStatus: 'collecting',
      incidentDraft: {
        incidentDate: null,
        incidentTime: null,
        incidentLocation: null,
        incidentDescription: null,
        vehicleDamage: null,
        injuryStatus: 'unknown',
        otherVehicleInvolved: 'unknown',
        additionalNotes: null,
      },
      missingFields: ['incidentDate'],
    });

    const sendSpy = vi
      .spyOn(apiClient, 'sendConversationMessage')
      .mockResolvedValue({
        sessionId: 'sess-1',
        messageId: 'msg-1',
        assistantMessage: 'समजलं. कोणाला दुखापत झाली आहे का?',
        language: 'mr-IN',
        incidentDraft: {
          incidentDate: 'काल',
          incidentTime: null,
          incidentLocation: 'सोलापूर',
          incidentDescription: 'मागून धडक दिली',
          vehicleDamage: null,
          injuryStatus: 'unknown',
          otherVehicleInvolved: 'yes',
          additionalNotes: null,
        },
        missingFields: ['vehicleDamage'],
        conversationStatus: 'collecting',
        safetyStatus: 'normal',
        provider: 'mock-groq',
        latencyMs: 120,
      });

    const synthSpy = vi
      .spyOn(apiClient, 'synthesizeSpeech')
      .mockRejectedValueOnce(new Error('TTS timeout'))
      .mockResolvedValueOnce({
        audioBase64: window.btoa('mp3'),
        mimeType: 'audio/mpeg',
        provider: 'mock-sarvam',
        latencyMs: 90,
      });

    URL.createObjectURL = vi.fn(() => 'blob:tts');
    URL.revokeObjectURL = vi.fn();
    (window as unknown as Record<string, unknown>).Audio = class {
      onplay: (() => void) | null = null;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      pause = vi.fn();
      play = vi.fn(async () => {
        this.onplay?.();
      });
    };

    const { result } = renderHook(() => useConversationController('mr-IN'));

    await act(async () => {
      await result.current.submitTypedText(
        'काल संध्याकाळी सोलापूरमध्ये गाडीने धडक दिली.',
      );
    });

    // Conversation succeeded, TTS failed -> recoveryKind is tts_failed
    expect(result.current.transcript).toHaveLength(2);
    expect(result.current.recoveryKind).toBe('tts_failed');
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // Retry Audio must NOT re-call sendConversationMessage
    await act(async () => {
      await result.current.retryLastAction();
    });

    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(synthSpy).toHaveBeenCalledTimes(2);
    expect(result.current.state).toBe('speaking');
  });

  it('retries failed conversation turn without duplicating messageId or recording', async () => {
    vi.spyOn(apiClient, 'createConversation').mockResolvedValue({
      sessionId: 'sess-2',
      language: 'en-IN',
      greeting: 'Hello!',
      conversationStatus: 'collecting',
      incidentDraft: {
        incidentDate: null,
        incidentTime: null,
        incidentLocation: null,
        incidentDescription: null,
        vehicleDamage: null,
        injuryStatus: 'unknown',
        otherVehicleInvolved: 'unknown',
        additionalNotes: null,
      },
      missingFields: [],
    });

    const sendSpy = vi
      .spyOn(apiClient, 'sendConversationMessage')
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        sessionId: 'sess-2',
        messageId: 'msg-retry',
        assistantMessage: 'Noted. Is anyone injured?',
        language: 'en-IN',
        incidentDraft: {
          incidentDate: 'Yesterday',
          incidentTime: null,
          incidentLocation: null,
          incidentDescription: 'Rear collision',
          vehicleDamage: null,
          injuryStatus: 'unknown',
          otherVehicleInvolved: 'yes',
          additionalNotes: null,
        },
        missingFields: [],
        conversationStatus: 'collecting',
        safetyStatus: 'normal',
        provider: 'mock-groq',
        latencyMs: 80,
      });

    const { result } = renderHook(() => useConversationController('en-IN'));

    await act(async () => {
      result.current.setVoiceOutputEnabled(false);
    });

    await act(async () => {
      await result.current.submitTypedText('Yesterday a car hit me.');
    });

    expect(result.current.recoveryKind).toBe('conversation_failed');
    expect(result.current.transcript).toHaveLength(0);

    await act(async () => {
      await result.current.retryLastAction();
    });

    expect(sendSpy).toHaveBeenCalledTimes(2);
    expect(result.current.transcript).toHaveLength(2);
    expect(result.current.state).toBe('idle');
  });

  it('never invokes STT for typed input and clears stale errors on new valid interaction', async () => {
    const transcribeSpy = vi.spyOn(apiClient, 'transcribeAudio');
    vi.spyOn(apiClient, 'createConversation').mockResolvedValue({
      sessionId: 'sess-3',
      language: 'hi-IN',
      greeting: 'नमस्कार!',
      conversationStatus: 'collecting',
      incidentDraft: {
        incidentDate: null,
        incidentTime: null,
        incidentLocation: null,
        incidentDescription: null,
        vehicleDamage: null,
        injuryStatus: 'unknown',
        otherVehicleInvolved: 'unknown',
        additionalNotes: null,
      },
      missingFields: [],
    });

    vi.spyOn(apiClient, 'sendConversationMessage')
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({
        sessionId: 'sess-3',
        messageId: 'msg-ok',
        assistantMessage: 'क्या किसी को चोट लगी है?',
        language: 'hi-IN',
        incidentDraft: {
          incidentDate: 'कल शाम',
          incidentTime: null,
          incidentLocation: null,
          incidentDescription: 'टक्कर हुई',
          vehicleDamage: null,
          injuryStatus: 'unknown',
          otherVehicleInvolved: 'yes',
          additionalNotes: null,
        },
        missingFields: [],
        conversationStatus: 'collecting',
        safetyStatus: 'normal',
        provider: 'mock-groq',
        latencyMs: 60,
      });

    const { result } = renderHook(() => useConversationController('hi-IN'));

    await act(async () => {
      result.current.setVoiceOutputEnabled(false);
    });

    await act(async () => {
      await result.current.submitTypedText('कल शाम मेरी रिक्शा को टक्कर लगी।');
    });
    expect(result.current.errorMessage).toBe('Temporary failure');

    await act(async () => {
      await result.current.submitTypedText('कल शाम मेरी रिक्शा को टक्कर लगी।');
    });

    expect(transcribeSpy).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.recoveryKind).toBe('none');
    expect(result.current.transcript).toHaveLength(2);
  });
});
