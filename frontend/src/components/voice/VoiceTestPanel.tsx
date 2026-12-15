import { Lock } from 'lucide-react';
import { useState } from 'react';
import { useMicDiagnostics } from '../../hooks/useMicDiagnostics';
import { useVoiceController } from '../../hooks/useVoiceController';
import { LanguageSelector } from './LanguageSelector';
import { MicrophoneButton } from './MicrophoneButton';
import { TextInputFallback } from './TextInputFallback';
import { TranscriptPanel } from './TranscriptPanel';
import { VoiceDiagnosticsPanel } from './VoiceDiagnosticsPanel';
import { VoiceStatus } from './VoiceStatus';

export function VoiceTestPanel() {
  const [micTestActive, setMicTestActive] = useState(false);
  const controller = useVoiceController({
    isDiagnosticMicActive: micTestActive,
  });
  const micDiagnostics = useMicDiagnostics(controller.isRecognitionActive);

  if (micDiagnostics.isTesting !== micTestActive) {
    setMicTestActive(micDiagnostics.isTesting);
  }

  const isBusy =
    controller.state === 'processing' || controller.state === 'speaking';

  return (
    <section
      aria-label="Multilingual voice test workspace"
      className="space-y-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-900 uppercase">
            Phase 2 · Voice Feasibility
          </span>
          <h2 className="mt-2 text-xl font-semibold text-stone-900">
            Multilingual Voice Test
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Speak in Marathi, Hindi, or English to verify browser speech
            recognition, spoken playback, and text fallback. Responses in this
            phase are deterministic local voice-test acknowledgments.
          </p>
        </div>
      </div>

      <LanguageSelector
        selectedLanguage={controller.language}
        onSelectLanguage={controller.changeLanguage}
        disabled={controller.state === 'processing'}
      />

      <VoiceStatus
        language={controller.language}
        state={controller.state}
        recognitionPhase={controller.recognitionPhase}
        errorMessage={controller.errorMessage}
        synthesisNotice={controller.synthesisNotice}
        recognitionCapability={controller.recognitionCapability}
        synthesisSupported={controller.synthesisSupported}
        voiceMatch={controller.voiceMatch}
        onDismissError={controller.dismissError}
      />

      <MicrophoneButton
        state={controller.state}
        hasStarted={controller.hasStarted}
        canSpeak={
          controller.synthesisSupported &&
          controller.voiceMatch.matchType !== 'none'
        }
        hasAssistantMessage={controller.lastAssistantMessage !== null}
        recognitionSupported={controller.recognitionCapability.isSupported}
        micDisabledReason={micDiagnostics.isTesting}
        onStartVoiceTest={controller.startVoiceTest}
        onStartListening={controller.startListening}
        onStopListening={controller.stopListening}
        onStopSpeaking={controller.stopSpeaking}
        onReplayLastResponse={controller.replayLastResponse}
      />

      <TranscriptPanel
        interimTranscript={controller.interimTranscript}
        entries={controller.transcript}
        onClear={controller.clearConversation}
      />

      <TextInputFallback
        language={controller.language}
        disabled={isBusy}
        onSubmitText={controller.submitText}
      />

      {import.meta.env.DEV && (
        <VoiceDiagnosticsPanel
          language={controller.language}
          recognitionPhase={controller.recognitionPhase}
          isRecognitionActive={controller.isRecognitionActive}
          diagnosticEvents={controller.diagnosticEvents}
          onClearDiagnostics={controller.clearDiagnostics}
          micDiagnostics={micDiagnostics}
          synthesisSupported={controller.synthesisSupported}
          synthesisVoices={controller.synthesisVoices}
          lastSynthesisEvent={controller.lastSynthesisEvent}
          onTestSelectedVoice={controller.testSelectedVoice}
        />
      )}

      <div className="rounded-xl border border-stone-200 bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-stone-600">
        <div className="flex items-start gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
          <p>
            <strong>Privacy Notice:</strong> Microphone access starts only when
            you tap a voice control. Browser speech services may process audio
            remotely. RickshaSathi AI does not store raw audio or persist Phase 2
            transcripts. Please use synthetic incident details only and never
            share Aadhaar numbers, OTPs, or banking details.
          </p>
        </div>
      </div>
    </section>
  );
}
