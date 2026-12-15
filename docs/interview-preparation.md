# Technical Interview Preparation

Factual talking points grounded in the actual codebase (`D:\Company PR_Tasks\RickshaSathi-AI`):

1. **Why this use case & why voice instead of a form?**
   - Auto-rickshaw drivers in India often speak Marathi or Hindi fluently but struggle with English-heavy forms right after an accident. Voice + 1-question-at-a-time guidance reduces cognitive load while producing structured documentation.
2. **Why Marathi, Hindi, and English?**
   - Covers regional Marathi (`mr-IN`), widely spoken Hindi (`hi-IN`), and Indian English (`en-IN`) with Devanagari-first UI localization (`frontend/src/config/i18n.ts`).
3. **Why Groq Whisper (`whisper-large-v3`), `openai/gpt-oss-120b`, and Edge TTS?**
   - Browser `SpeechRecognition` failed on Windows 11 (`no-speech` in ~1.35s) and Windows lacked a Marathi `speechSynthesis` voice. Groq `GROQ_API_KEY` powers both STT (`groqSpeechProvider.ts`, free-tier) and LLM (`groqProvider.ts`), while Python `edge-tts==7.4.2` (`edgeTtsProvider.ts`) provides natural `mr-IN-AarohiNeural`, `hi-IN-SwaraNeural`, and `en-IN-NeerjaNeural` voices without extra paid keys.
4. **How does audio move through the system?**
   - `useAudioRecorder.ts` (`MediaRecorder` + Web Audio RMS silence check) → `POST /api/v1/speech/transcribe` (Multer 2.5 memory storage, 2 MB limit) → `GroqSpeechProvider` → editable transcript review → `POST /api/v1/conversations/:sessionId/messages` → `POST /api/v1/speech/synthesize` → `EdgeTtsProvider` → `useAudioPlayback.ts` (`HTMLAudioElement`).
5. **How are sessions & drafts managed?**
   - `SessionService` (`backend/src/services/sessionService.ts`) uses UUID v4 IDs, 30-min TTL, max 100 sessions, `processedMessageIds` duplicate guard, `inFlight` turn lock, and `draftRevision` optimistic concurrency (`PATCH /draft`).
6. **How is incorrect transcription or finalization prevented?**
   - Editable transcript review before sending; `evaluateIncidentCompleteness` (`backend/src/schemas/incident.ts`, `frontend/src/utils/incidentCompleteness.ts`); explicit `confirmed: true` checkbox invalidated on edits (`IncidentReview.tsx`); `safety_pause` blocks finalization (`ReportService.ts`); duplicate `POST /finalize` returns the same immutable snapshot.
7. **What happens on HTTP 429 or TTS failure?**
   - `parseRetryAfterHeader` (`providerError.ts`) forwards `Retry-After` without retry storms; `useConversationController.ts` preserves assistant text on TTS failure and offers `Retry Audio` without re-calling the LLM.
8. **How was the Windows UTF-8 issue diagnosed?**
   - Direct `edge-tts` CLI succeeded, while Node `spawn` without `PYTHONUTF8=1` failed with `UnicodeEncodeError: 'utf-8' codec can't encode character '\udc8d'`. Fixed in `edge_tts_bridge.py` (`sys.stdin.buffer.read().decode("utf-8")`) and `edgeTtsProvider.ts` (`Buffer.from(..., 'utf8')` + `PYTHONUTF8=1`).
9. **Security, limitations & 1,000-user scaling:**
   - Keys stay in `backend/.env` (gitignored); sessions are in-memory bearer UUIDs lost on restart; `localStorage` is unencrypted. Scaling to 1,000 concurrent users requires Redis, PostgreSQL, auth, and an SLA-backed TTS provider (`docs/reliability-and-security.md`).
10. **Intentional scope exclusions:**
    - No auth, payments, real insurer/WhatsApp/telephony integrations, Docker/K8s, or production databases.
