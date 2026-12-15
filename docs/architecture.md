# Architecture & Engineering Decisions

## Monorepo Structure

RickshaSathi AI uses a lightweight npm workspace monorepo at the repository root:

- `frontend/` — React + Vite + TypeScript + Tailwind CSS v4 application.
- `backend/` — Node.js + Express + TypeScript API server.
- `docs/` — Architecture, implementation log, failure log, and user testing notes.

## Key Phase 1 Decisions

1. **Same-Origin Development Proxy over Unrestricted CORS:**
   - Vite proxies `/health` and `/api` from `http://localhost:5173` to `http://localhost:3000`.
   - Frontend code uses relative paths (`/health`), avoiding unnecessary permissive CORS headers.

2. **Separated Express App and HTTP Server Lifecycle:**
   - `backend/src/app.ts` exports `createApp()` independently of `backend/src/index.ts`.
   - This allows Supertest integration tests to exercise the Express app without binding to a TCP port.

3. **Environment Validation Without Blocking Phase 1:**
   - `backend/src/config/env.ts` validates `PORT` and `NODE_ENV` via Zod (`parseEnv`) while keeping `GROQ_API_KEY` and `GROQ_MODEL` optional in Phase 1.

4. **Tailwind CSS v4 Integration:**
   - Uses `@tailwindcss/vite` in `frontend/vite.config.ts` and `@import "tailwindcss";` in `frontend/src/index.css` without legacy v3 config files.

5. **Security Defaults:**
   - `helmet()` middleware and `app.disable('x-powered-by')` on Express.
   - `express.json({ limit: '64kb' })` to bound request payload sizes.
   - Centralized error handler returning safe JSON messages without stack traces or secret values.

## Key Phase 2 Decisions

1. **Modular Voice Hooks & Controller Separation:**
   - `useSpeechRecognition` encapsulates browser STT detection, bounded session timers, stale-event ignoring (`sessionIdRef`), and single-commit final transcript deduplication.
   - `useSpeechSynthesis` encapsulates `speechSynthesis` voice loading, exact/base language matching without cross-language substitution, and utterance lifecycle tracking.
   - `useVoiceController` coordinates state transitions (`idle`, `listening`, `processing`, `speaking`, `error`), blocks microphone activation during TTS playback, and routes both voice and text fallback through one pipeline.

2. **Honest Language Voice Matching:**
   - If the browser lacks a `mr-IN` or `mr` voice, `matchVoiceForLanguage` returns `matchType: 'none'` and displays a clear notice rather than speaking Marathi text with an English or Hindi voice.

3. **Always-Available Text Fallback:**
   - Users can submit Unicode Marathi, Hindi, or English text even when `SpeechRecognition` is unsupported or microphone permission is denied.

## Key Phase 2.1 Stabilization Decisions

1. **Event-Driven STT -> TTS Sequencing:**
   - `useVoiceController` buffers pending TTS output when `onFinalTranscript` arrives and triggers `speechSynthesis.speak()` only after `recognition.onend` confirms the microphone session has closed.
2. **Dev-Only Hardware & Lifecycle Diagnostics:**
   - `useMicDiagnostics` and `VoiceDiagnosticsPanel` (`import.meta.env.DEV`) separate hardware microphone input verification (`getUserMedia` + Web Audio RMS level) from `SpeechRecognition` cloud/browser transcription and `speechSynthesis.getVoices()` availability.

## Key Phase 2.2 + Phase 3 Architecture Decisions

1. **Provider-Backed Turn-Based Pipeline:**
   - Replaced browser-only `SpeechRecognition`/`speechSynthesis` as the primary path with `MediaRecorder` + silence detection -> Express `/api/v1/speech/transcribe` (Sarvam `saaras:v4`) -> editable transcript -> `/api/v1/conversations/:sessionId/messages` (Groq `llama-3.3-70b-versatile`) -> `/api/v1/speech/synthesize` (Sarvam `bulbul:v4-flash`) -> `HTMLAudioElement`.
2. **Shared Voice & Text Session:**
   - Both spoken transcripts and typed multiline messages route through the same `ConversationService` and `SessionService` state machine, preserving context and `incidentDraft` across turns and language switches.
3. **Granular Failure Recovery:**
   - `useConversationController` isolates STT, conversation, and TTS failures so users can retry a failed conversation turn without re-recording, or retry TTS/autoplay without regenerating the LLM response.




## Key Phase 3.2 Migration Decisions

1. **Split `SttProvider` and `TtsProvider` (`CompositeSpeechProvider`):**
   - `backend/src/providers/speechProvider.ts` separates `SttProvider` and `TtsProvider`, allowing `STT_PROVIDER=groq` (`GroqSpeechProvider` using `whisper-large-v3`) and `TTS_PROVIDER=edge` (`EdgeTtsProvider` using `edge_tts_bridge.py`) without requiring `SARVAM_API_KEY`.
2. **Deterministic `backend/.env` Resolution:**
   - `backend/src/config/env.ts` resolves `BACKEND_ENV_PATH` via `import.meta.url` so `loadEnv()` loads `backend/.env` regardless of working directory.
3. **Subprocess-Isolated Edge TTS:**
   - Node spawns the `.venv` Python interpreter with `shell: false`, passes JSON via `stdin`, reads MP3 bytes from `stdout` (5 MB limit, 15s timeout), and never interpolates user text into shell commands.

## Key Phase 4 & Phase 5 Decisions

1. **Authoritative Draft Revisioning & Idempotency:**
   - `SessionService` tracks `draftRevision` and `finalizedReportsByRevision` so stale review screens return `409 revision_conflict` and duplicate finalize requests return the exact immutable snapshot.
2. **Shared Completeness Rules:**
   - `evaluateIncidentCompleteness` in `backend/src/schemas/incident.ts` and `frontend/src/utils/incidentCompleteness.ts` applies identical rules for essential vs optional fields and distinguishes unanswered fields from negative answers.
3. **Native Print-to-PDF & Local-Only Confirmed History:**
   - Uses `@media print` A4 portrait CSS with `window.print()` (avoiding heavy PDF libraries) and `localStorage` strictly for explicitly confirmed reports.

## Summary of Reliability & Technical Debt Decisions (Phase 6)

- **Legacy Phase 2 Browser Speech Files:** `useSpeechRecognition.ts`, `useSpeechSynthesis.ts`, `useVoiceController.ts`, and `VoiceTestPanel.tsx` are retained as documented technical debt so existing 13 unit/component tests remain intact without regression risk.
- **Unknown Injury Status Policy:** `injuryStatus: "unknown"` keeps `isEligibleForReview: false` and explains why injury clarification is needed before finalization, preventing drivers from accidentally finalizing unverified safety states.

## Voice Interaction Sequence (Happy Path)

```mermaid
sequenceDiagram
  participant Driver
  participant UI as React + useConversationController
  participant API as Express Backend
  participant Whisper as Groq Whisper (whisper-large-v3)
  participant LLM as Groq LLM (openai/gpt-oss-120b)
  participant TTS as Edge TTS (Python Bridge)

  Driver->>UI: Tap Speak & describe incident
  UI->>UI: MediaRecorder + Web Audio silence check
  UI->>API: POST /api/v1/speech/transcribe (audio Blob)
  API->>Whisper: POST /audio/transcriptions (mr/hi/en)
  Whisper-->>API: Transcript
  API-->>UI: { transcript, latencyMs }
  Driver->>UI: Review / edit transcript & tap Send
  UI->>API: POST /api/v1/conversations/:id/messages
  API->>LLM: System prompt + history + currentDraft
  LLM-->>API: Structured JSON (Zod validated)
  API-->>UI: { assistantMessage, incidentDraft, draftRevision }
  UI->>API: POST /api/v1/speech/synthesize
  API->>TTS: stdin UTF-8 JSON -> stdout MP3
  TTS-->>API: MP3 bytes
  API-->>UI: { audioBase64, mimeType: "audio/mpeg" }
  UI->>Driver: Play MP3 via HTMLAudioElement
```

## TTS Failure Recovery (No Duplicate LLM Turn)

```mermaid
sequenceDiagram
  participant Driver
  participant UI as useConversationController
  participant API as Express Backend

  UI->>API: POST /api/v1/conversations/:id/messages
  API-->>UI: 200 { assistantMessage, incidentDraft, draftRevision }
  UI->>UI: Append assistantMessage to transcript
  UI->>API: POST /api/v1/speech/synthesize
  API-->>UI: 502 / 504 TTS Error
  UI->>Driver: Keep assistant text visible & show "Retry Audio"
  Driver->>UI: Tap "Retry Audio"
  UI->>API: POST /api/v1/speech/synthesize (TTS-only retry, no LLM call)
  API-->>UI: 200 { audioBase64 }
  UI->>Driver: Play MP3 via HTMLAudioElement
```
