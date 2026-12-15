# Failure Log

## 1. Environment Issue: PowerShell Executable Missing from `%PATH%`

- **Observed:** Initial `run_command` execution failed with:
  `exec: "d:\\Company PR_Tasks\\RickshaSathi-AI\\powershell": executable file not found in %PATH%.`
- **Classification:** Local Windows environment / `%PATH%` configuration issue (not an application failure).
- **Root Cause:** `C:\Windows\System32\WindowsPowerShell\v1.0` was not present in the user `%PATH%` seen by the terminal runner.
- **Resolution:** User added `C:\Windows\System32\WindowsPowerShell\v1.0` to the user `PATH` and restarted Antigravity. Subsequent command execution (`Get-Location`, `Get-ChildItem -Force`, `node -v`, `npm -v`, `git --version`) succeeded with exit code 0.

## 2. Dependency Resolution: `globals@^25.1.0` `ETARGET`

- **Observed:** Initial `npm install` failed with `npm error notarget No matching version found for globals@^25.1.0`.
- **Root Cause:** Latest published `globals` version was `17.15.0`.
- **Resolution:** Verified latest version with `npm view globals version` (`17.15.0`) and updated `backend/package.json` and `frontend/package.json` to `"globals": "^17.15.0"`. Re-running `npm install` succeeded.

## 3. Backend Lint: Unused `_next` Parameter in Express Error Handler

- **Observed:** `eslint .` in `backend/` failed on `backend/src/middleware/errorHandler.ts` with `@typescript-eslint/no-unused-vars` for `_next`.
- **Root Cause:** Express requires 4 parameters `(err, _req, res, _next)` to register an error-handling middleware, and the default `@typescript-eslint/no-unused-vars` rule flags unused `_next`.
- **Resolution:** Added `void _next;` inside `errorHandler` without disabling lint rules globally. Re-running `npm run lint` passed with 0 errors and 0 warnings.

## 4. Phase 1 Browser Observation: Missing `favicon.ico`

- **Observed:** Manual browser check during Phase 1 reported a 404 for `/favicon.ico`.
- **Resolution:** Created an original lightweight SVG icon at `frontend/public/favicon.svg` and linked it in `frontend/index.html`.

## 5. Phase 2.1 Browser Voice Testing Failures

- **Observed (User Manual Testing on Windows 11):**
  - Microphone button activated, but speaking Marathi, Hindi, and English produced `No speech was detected. Please try again or type below.`
  - Marathi and Hindi TTS failed; English TTS succeeded.
  - Microphone and speaker overlap prevention failed.
- **Confirmed Code Root Causes:**
  1. `useSpeechRecognition.ts` set `isListening(true)` and `useVoiceController.ts` set `state = 'listening'` synchronously on `instance.start()` before `onstart`/`onaudiostart` fired.
  2. `useSpeechRecognition.ts` emitted `onFinalTranscript` immediately before `recognition.onend` fired, and `useVoiceController.ts` immediately called `synthesis.speak()` while the recognition session was still tearing down.
  3. `useSpeechRecognition.ts` allowed `onend` after `onerror` to fire `onEnd()` without guarding `hasErroredRef`.
  4. `useSpeechSynthesis.ts` lacked a synchronous `isSpeakingRef` guard against rapid clicks.
  5. `TranscriptEntry` lacked a `source` field (`microphone` vs `typed` vs `assistant`).
- **Suspected Environmental Causes (Pending Manual Retesting):**
  - Windows/browser default microphone selection or audio input level issues causing `no-speech` in `SpeechRecognition`.
  - Missing Windows/browser Marathi (`mr-IN`) and Hindi (`hi-IN`) TTS voice packs (expected on default Windows 11 setups).
- **Implemented Fixes:**
  - Fixed STT/TTS/controller lifecycle ordering, added `useMicDiagnostics` (`getUserMedia` + Web Audio meter), added dev-only STT event & TTS voice inventory diagnostics, and added `source` tracking on transcript entries.

## 6. Phase 2.2 + Phase 3 Verification Observations

- **User Mic Diagnostic Result:** `getUserMedia` opened stream, but `Audio activity: None yet` and `Peak level: 0%` confirmed a silent microphone input on the user's Windows 11 setup—explaining why `SpeechRecognition` ended in ~1.35s with `no-speech`. Added device selection and silence detection before Sarvam STT upload.
- **Multer 1.x Deprecation:** Initial `multer@^1.4.5-lts.2` install emitted a deprecation/vulnerability warning; upgraded immediately to `multer@^2.5.0`.
- **Live Groq `en-IN` Hinglish Code-Switching:** Live `en-IN` test returned valid JSON (`858 ms`), but `assistantMessage` was `"Koi chot lagi kya?"` instead of pure English. Documented in `docs/ai-evaluation.md`.

## 7. Phase 3.2 Environment & Model Observations

- **Previous `SARVAM_API_KEY` Missing in Running Backend:** `loadEnv()` called `dotenv.config()` without an explicit path, so launching from the repository root did not read `backend/.env` (and any pre-existing server process on port 3000 kept older env state). Fixed by resolving `BACKEND_ENV_PATH` via `import.meta.url` in `backend/src/config/env.ts`.
- **`llama-3.3-70b-versatile` Unavailable on User Groq Account:** Querying `/openai/v1/models` confirmed `openai/gpt-oss-120b`, `whisper-large-v3`, and `whisper-large-v3-turbo` are available, whereas `llama-3.3-70b-versatile` returned `model_unavailable` (`502`).






## 8. Hotfix: Node.js to Edge TTS Python Bridge Windows Encoding Failure

- **Observed:** `POST /api/v1/speech/synthesize` with Marathi text (`"नमस्कार, मी रिक्षासाथी आहे."`) returned HTTP `502` (`{"error":"Edge TTS speech generation failed.","code":"provider_error"}`) while standalone CLI `python -m edge_tts` succeeded.
- **Confirmed Root Cause:** In Windows terminals without `PYTHONUTF8=1`, Python's `sys.stdin.read()` in `backend/python/edge_tts_bridge.py` decoded UTF-8 JSON bytes using the Windows ANSI code page (`cp1252`), corrupting Devanagari bytes into lone surrogates and crashing with `UnicodeEncodeError: 'utf-8' codec can't encode character '\udc8d' in position 11: surrogates not allowed`.
- **Resolution:**
  - Updated `backend/python/edge_tts_bridge.py` to read raw bytes via `sys.stdin.buffer.read().decode("utf-8")` and write UTF-8 errors via `sys.stderr.buffer`.
  - Updated `backend/src/providers/edgeTtsProvider.ts` to send `Buffer.from(JSON.stringify(payload), 'utf8')`, set `PYTHONUTF8: '1'` and `PYTHONIOENCODING: 'utf-8'` in `spawn` `env`, verify `edge_tts_bridge.py` exists, and log sanitized subprocess diagnostics (`pythonPath`, `scriptPath`, `cwd`, `exitCode`, `signal`, `timedOut`, `audioBytes`, `stderr`).
- **Verification:** `npm test` (59/59 passed) and live `POST http://localhost:3000/api/v1/speech/synthesize` returned HTTP `200` with valid MP3s (`fff364c4`) for `mr-IN` (20,880 bytes, 2626 ms), `hi-IN` (29,376 bytes, 3933 ms), and `en-IN` (18,432 bytes, 2369 ms).

## 9. Hotfix: Marathi Speech Accuracy, Field Extraction & Localization

- **Observed:**
  - Whisper transcribed Marathi speech with phonetic typos (`"माकचा भाग"`, `"नों संद्याकाली सावस्ता जाला"`).
  - LLM left `incidentTime` as `"संध्याकाळी"` and placed garbled time speech into `additionalNotes`.
  - Marathi UI had unnatural/incomplete translations (`"दुखापत स्थिती"`, `"चालकाची पुष्टी: पुष्टी केलेली"`, English report heading on Marathi reports).
- **Resolution:**
  - Added `MARATHI_WHISPER_PROMPT` domain vocabulary to `GroqSpeechProvider` for `mr-IN` only.
  - Added Marathi STT normalization and time/damage field-routing rules to `backend/src/prompts/system.ts` (never inventing uncertain times or dumping garbled time text into `additionalNotes`).
  - Updated `frontend/src/config/i18n.ts` and `PrintableIncidentReport.tsx` for natural Marathi labels, localized report heading (`रिक्षासाथी AI — प्राथमिक अपघात अहवाल`), locale-aware dates, and print-dialog header/footer guidance.
- **Note:** Real microphone Marathi STT accuracy remains pending manual browser testing with live voice input.
