import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_LANGUAGE } from '../config/languages';
import {
  ApiClientError,
  createConversation,
  deleteConversation,
  finalizeConversationReport,
  sendConversationMessage,
  synthesizeSpeech,
  transcribeAudio,
  updateConversationDraft,
} from '../services/apiClient';
import { saveConfirmedReport } from '../services/reportStorage';
import type {
  ConversationStatus,
  IncidentDraft,
  RecoveryKind,
  SafetyStatus,
  TurnLatencyMetrics,
  UnifiedControllerState,
} from '../types/conversation';
import type { FinalizedIncidentReport } from '../types/report';
import type { SupportedLanguageCode, TranscriptEntry } from '../types/voice';
import { evaluateIncidentCompleteness } from '../utils/incidentCompleteness';
import {
  SILENT_MIC_MESSAGES,
  useAudioRecorder,
  type RecordedAudioResult,
} from './useAudioRecorder';
import { useAudioPlayback } from './useAudioPlayback';

function createClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createEmptyDraft(): IncidentDraft {
  return {
    incidentDate: null,
    incidentTime: null,
    incidentLocation: null,
    incidentDescription: null,
    vehicleDamage: null,
    injuryStatus: 'unknown',
    otherVehicleInvolved: 'unknown',
    additionalNotes: null,
  };
}

export function useConversationController(
  initialLanguage: SupportedLanguageCode = DEFAULT_LANGUAGE,
) {
  const [language, setLanguage] = useState<SupportedLanguageCode>(initialLanguage);
  const [state, setState] = useState<UnifiedControllerState>('idle');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [incidentDraft, setIncidentDraft] = useState<IncidentDraft>(createEmptyDraft);
  const [draftRevision, setDraftRevision] = useState<number>(1);
  const [finalizedReport, setFinalizedReport] =
    useState<FinalizedIncidentReport | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [conversationStatus, setConversationStatus] =
    useState<ConversationStatus>('collecting');
  const [safetyStatus, setSafetyStatus] = useState<SafetyStatus>('normal');
  const [editableTranscript, setEditableTranscript] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recoveryKind, setRecoveryKind] = useState<RecoveryKind>('none');
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [latencyMetrics, setLatencyMetrics] = useState<TurnLatencyMetrics>({
    sttMs: null,
    llmMs: null,
    ttsMs: null,
    totalMs: null,
  });

  const epochRef = useRef(0);
  const inFlightRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const languageRef = useRef<SupportedLanguageCode>(initialLanguage);
  const lastRecordingRef = useRef<RecordedAudioResult | null>(null);
  const pendingMessageRef = useRef<{
    messageId: string;
    text: string;
    language: SupportedLanguageCode;
    source: 'microphone' | 'typed';
  } | null>(null);
  const lastAssistantTextRef = useRef<{
    text: string;
    language: SupportedLanguageCode;
  } | null>(null);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const playback = useAudioPlayback({
    onPlaybackStart: () => {
      setState('speaking');
    },
    onPlaybackEnd: () => {
      setState((prev) => (prev === 'speaking' ? 'idle' : prev));
    },
    onPlaybackBlocked: () => {
      setRecoveryKind('autoplay_blocked');
      setState('idle');
    },
    onPlaybackError: (msg) => {
      setErrorMessage(msg);
      setRecoveryKind('tts_failed');
      setState('recoverable_error');
    },
  });

  const runTtsForText = useCallback(
    async (text: string, targetLang: SupportedLanguageCode, epoch: number) => {
      lastAssistantTextRef.current = { text, language: targetLang };
      if (!voiceOutputEnabled) {
        setState('idle');
        return;
      }

      setState('generating_audio');
      const ttsStart = Date.now();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const ttsRes = await synthesizeSpeech(
          text,
          targetLang,
          controller.signal,
        );
        if (epochRef.current !== epoch) {
          return;
        }
        const ttsElapsed = ttsRes.latencyMs || Date.now() - ttsStart;
        setLatencyMetrics((prev) => ({
          ...prev,
          ttsMs: ttsElapsed,
        }));
        await playback.playBase64Audio(ttsRes.audioBase64, ttsRes.mimeType);
      } catch (err) {
        if (epochRef.current !== epoch || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        const msg =
          err instanceof ApiClientError
            ? err.message
            : 'Unable to generate spoken audio. You can read the response above or retry audio.';
        setErrorMessage(msg);
        setRecoveryKind('tts_failed');
        setState('recoverable_error');
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [playback, voiceOutputEnabled],
  );

  const ensureSession = useCallback(
    async (
      targetLang: SupportedLanguageCode,
      signal?: AbortSignal,
    ): Promise<string> => {
      if (sessionIdRef.current) {
        return sessionIdRef.current;
      }
      const created = await createConversation(targetLang, signal);
      sessionIdRef.current = created.sessionId;
      setSessionId(created.sessionId);
      setIncidentDraft(created.incidentDraft);
      setDraftRevision(created.draftRevision ?? 1);
      setMissingFields(created.missingFields);
      setConversationStatus(created.conversationStatus);
      return created.sessionId;
    },
    [],
  );

  const sendMessageInternal = useCallback(
    async (
      text: string,
      targetLang: SupportedLanguageCode,
      source: 'microphone' | 'typed',
      existingMessageId?: string,
      sttLatencyMs: number | null = null,
    ): Promise<boolean> => {
      const trimmed = text.trim();
      if (!trimmed || inFlightRef.current) {
        return false;
      }

      inFlightRef.current = true;
      const epoch = epochRef.current;
      const turnStartedAt = Date.now();
      const messageId = existingMessageId ?? createClientId('msg');

      pendingMessageRef.current = {
        messageId,
        text: trimmed,
        language: targetLang,
        source,
      };

      setErrorMessage(null);
      setRecoveryKind('none');
      setState('thinking');

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const activeSessionId = await ensureSession(targetLang, controller.signal);
        const res = await sendConversationMessage(
          activeSessionId,
          { messageId, message: trimmed, language: targetLang },
          controller.signal,
        );

        if (epochRef.current !== epoch) {
          return false;
        }

        const nowIso = new Date().toISOString();
        const userEntry: TranscriptEntry = {
          id: createClientId('user'),
          sender: 'user',
          source,
          text: trimmed,
          language: targetLang,
          timestamp: nowIso,
        };
        const assistantEntry: TranscriptEntry = {
          id: createClientId('assistant'),
          sender: 'assistant',
          source: 'assistant',
          text: res.assistantMessage,
          language: res.language,
          timestamp: nowIso,
        };

        setTranscript((prev) => [...prev, userEntry, assistantEntry]);
        setIncidentDraft(res.incidentDraft);
        if (typeof res.draftRevision === 'number') {
          setDraftRevision(res.draftRevision);
        }
        setMissingFields(res.missingFields);
        setConversationStatus(res.conversationStatus);
        setSafetyStatus(res.safetyStatus);
        setEditableTranscript('');
        pendingMessageRef.current = null;
        inFlightRef.current = false;

        setLatencyMetrics({
          sttMs: sttLatencyMs,
          llmMs: res.latencyMs,
          ttsMs: null,
          totalMs: Date.now() - turnStartedAt + (sttLatencyMs ?? 0),
        });

        await runTtsForText(res.assistantMessage, res.language, epoch);
        return true;
      } catch (err) {
        inFlightRef.current = false;
        if (epochRef.current !== epoch || (err instanceof Error && err.name === 'AbortError')) {
          return false;
        }
        if (err instanceof ApiClientError && (err.status === 410 || err.status === 404)) {
          setSessionId(null);
          sessionIdRef.current = null;
          setRecoveryKind('session_expired');
        } else {
          setRecoveryKind('conversation_failed');
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to process message. You can retry without re-recording.',
        );
        setState('recoverable_error');
        return false;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [ensureSession, runTtsForText],
  );

  const transcribeRecording = useCallback(
    async (recording: RecordedAudioResult) => {
      if (inFlightRef.current) {
        return;
      }
      lastRecordingRef.current = recording;

      if (recording.isSilent) {
        setErrorMessage(SILENT_MIC_MESSAGES[languageRef.current]);
        setRecoveryKind('silent_mic');
        setState('recoverable_error');
        return;
      }

      inFlightRef.current = true;
      const epoch = epochRef.current;
      setErrorMessage(null);
      setRecoveryKind('none');
      setState('transcribing');

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await transcribeAudio(
          recording.blob,
          languageRef.current,
          controller.signal,
        );
        if (epochRef.current !== epoch) {
          return;
        }
        inFlightRef.current = false;
        setLatencyMetrics((prev) => ({
          ...prev,
          sttMs: res.latencyMs,
        }));

        if (!res.transcript) {
          setErrorMessage(SILENT_MIC_MESSAGES[languageRef.current]);
          setRecoveryKind('stt_failed');
          setState('recoverable_error');
          return;
        }

        setEditableTranscript(res.transcript);
        setState('reviewing_transcript');
      } catch (err) {
        inFlightRef.current = false;
        if (epochRef.current !== epoch || (err instanceof Error && err.name === 'AbortError')) {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Speech transcription failed. Please retry or type below.',
        );
        setRecoveryKind('stt_failed');
        setState('recoverable_error');
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [],
  );

  const recorder = useAudioRecorder({
    isPlaybackActive: playback.isPlaying,
    onRecordingComplete: (result) => {
      void transcribeRecording(result);
    },
    onError: (msg) => {
      setErrorMessage(msg);
      setRecoveryKind('stt_failed');
      setState('recoverable_error');
    },
  });

  const startRecording = useCallback(async () => {
    if (inFlightRef.current || playback.isPlaying || recorder.isRecording) {
      return;
    }
    playback.stop();
    setErrorMessage(null);
    setRecoveryKind('none');
    setState('requesting_permission');
    const started = await recorder.startRecording();
    if (started) {
      setState('recording');
    }
  }, [playback, recorder]);

  const stopRecording = useCallback(() => {
    recorder.stopRecording();
  }, [recorder]);

  const cancelRecording = useCallback(() => {
    recorder.cancelRecording();
    setState('idle');
  }, [recorder]);

  const submitReviewedTranscript = useCallback(async () => {
    if (!editableTranscript.trim()) {
      return false;
    }
    return sendMessageInternal(
      editableTranscript,
      languageRef.current,
      'microphone',
      undefined,
      latencyMetrics.sttMs,
    );
  }, [editableTranscript, latencyMetrics.sttMs, sendMessageInternal]);

  const submitTypedText = useCallback(
    async (text: string): Promise<boolean> => {
      if (recorder.isRecording) {
        recorder.cancelRecording();
      }
      playback.stop();
      return sendMessageInternal(text, languageRef.current, 'typed');
    },
    [playback, recorder, sendMessageInternal],
  );

  const startConversation = useCallback(async () => {
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    const epoch = epochRef.current;
    setErrorMessage(null);
    setRecoveryKind('none');
    setState('thinking');

    try {
      const created = await createConversation(languageRef.current);
      if (epochRef.current !== epoch) {
        return;
      }
      sessionIdRef.current = created.sessionId;
      setSessionId(created.sessionId);
      setIncidentDraft(created.incidentDraft);
      setDraftRevision(created.draftRevision ?? 1);
      setMissingFields(created.missingFields);
      setConversationStatus(created.conversationStatus);
      setTranscript([
        {
          id: createClientId('assistant'),
          sender: 'assistant',
          source: 'assistant',
          text: created.greeting,
          language: created.language,
          timestamp: new Date().toISOString(),
        },
      ]);
      inFlightRef.current = false;
      await runTtsForText(created.greeting, created.language, epoch);
    } catch (err) {
      inFlightRef.current = false;
      if (epochRef.current !== epoch) {
        return;
      }
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to start conversation.',
      );
      setRecoveryKind('conversation_failed');
      setState('recoverable_error');
    }
  }, [runTtsForText]);

  const startNewConversation = useCallback(async () => {
    epochRef.current += 1;
    inFlightRef.current = false;
    abortRef.current?.abort();
    abortRef.current = null;
    recorder.cancelRecording();
    playback.clearAudio();

    const oldSessionId = sessionIdRef.current;
    sessionIdRef.current = null;
    setSessionId(null);
    setTranscript([]);
    setIncidentDraft(createEmptyDraft());
    setDraftRevision(1);
    setFinalizedReport(null);
    setMissingFields([]);
    setConversationStatus('collecting');
    setSafetyStatus('normal');
    setEditableTranscript('');
    setErrorMessage(null);
    setRecoveryKind('none');
    pendingMessageRef.current = null;
    lastRecordingRef.current = null;
    lastAssistantTextRef.current = null;
    setState('idle');

    if (oldSessionId) {
      await deleteConversation(oldSessionId).catch(() => {});
    }
  }, [playback, recorder]);

  const retryLastAction = useCallback(async () => {
    if (recoveryKind === 'stt_failed' && lastRecordingRef.current) {
      await transcribeRecording(lastRecordingRef.current);
      return;
    }
    if (
      (recoveryKind === 'conversation_failed' ||
        recoveryKind === 'session_expired') &&
      pendingMessageRef.current
    ) {
      const pending = pendingMessageRef.current;
      await sendMessageInternal(
        pending.text,
        pending.language,
        pending.source,
        pending.messageId,
      );
      return;
    }
    if (recoveryKind === 'tts_failed' && lastAssistantTextRef.current) {
      const last = lastAssistantTextRef.current;
      await runTtsForText(last.text, last.language, epochRef.current);
    }
  }, [recoveryKind, runTtsForText, sendMessageInternal, transcribeRecording]);

  const changeLanguage = useCallback(
    (nextLang: SupportedLanguageCode) => {
      if (nextLang === languageRef.current) {
        return;
      }
      if (recorder.isRecording) {
        recorder.cancelRecording();
      }
      playback.clearAudio();
      setLanguage(nextLang);
      languageRef.current = nextLang;
      setErrorMessage(null);
      setRecoveryKind('none');
      setState('idle');
    },
    [playback, recorder],
  );

  const dismissError = useCallback(() => {
    setErrorMessage(null);
    setRecoveryKind('none');
    setState('idle');
  }, []);

  const saveDraftEdits = useCallback(
    async (
      editedDraft: IncidentDraft,
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!sessionIdRef.current) {
        return { ok: false, error: 'No active conversation session.' };
      }
      try {
        const res = await updateConversationDraft(sessionIdRef.current, {
          expectedRevision: draftRevision,
          draft: editedDraft,
          language: languageRef.current,
        });
        setIncidentDraft(res.incidentDraft);
        setDraftRevision(res.draftRevision);
        setMissingFields(res.missingFields);
        setConversationStatus(res.conversationStatus);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to save incident changes.',
        };
      }
    },
    [draftRevision],
  );

  const finalizeReport = useCallback(
    async (options?: { saveLocally?: boolean }): Promise<{
      report: FinalizedIncidentReport | null;
      storageWarning: string | null;
      error: string | null;
    }> => {
      if (!sessionIdRef.current) {
        return {
          report: null,
          storageWarning: null,
          error: 'No active conversation session.',
        };
      }
      try {
        const report = await finalizeConversationReport(sessionIdRef.current, {
          expectedRevision: draftRevision,
          confirmed: true,
          language: languageRef.current,
        });
        setFinalizedReport(report);
        if (options?.saveLocally === false) {
          return {
            report,
            storageWarning: null,
            error: null,
          };
        }
        const storageRes = saveConfirmedReport(report);
        return {
          report,
          storageWarning: storageRes.error,
          error: null,
        };
      } catch (err) {
        return {
          report: null,
          storageWarning: null,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to finalize incident report.',
        };
      }
    },
    [draftRevision],
  );

  const completeness = evaluateIncidentCompleteness(incidentDraft);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return {
    language,
    state,
    sessionId,
    transcript,
    incidentDraft,
    draftRevision,
    completeness,
    finalizedReport,
    missingFields,
    conversationStatus,
    safetyStatus,
    editableTranscript,
    setEditableTranscript,
    errorMessage,
    recoveryKind,
    voiceOutputEnabled,
    setVoiceOutputEnabled,
    latencyMetrics,
    recorder,
    playback,
    changeLanguage,
    startConversation,
    startNewConversation,
    startRecording,
    stopRecording,
    cancelRecording,
    submitReviewedTranscript,
    submitTypedText,
    saveDraftEdits,
    finalizeReport,
    retryLastAction,
    dismissError,
  };
}
