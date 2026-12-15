# RickshaSathi AI — Voice-first incident reporting for auto-rickshaw drivers

**Speak. Report. Resolve.**

## Overview

Auto-rickshaw drivers in India often face steep language barriers and confusing paperwork immediately after a minor or major road accident. Filling out English-heavy forms under stress makes it easy to miss key details or miscommunicate what happened.

RickshaSathi AI solves this with a multilingual, voice-first conversation assistant built for **Marathi (`mr-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)**. A driver can describe an incident naturally by speaking or typing, answer one clear follow-up question at a time, review and correct extracted fields, explicitly confirm accuracy, and generate a structured preliminary incident report ready to print/save as PDF or download as JSON.

> **Important Disclaimer:** RickshaSathi AI is a preliminary incident-documentation assistant. It is **not** an insurance company, emergency service, police reporting platform, legal authority, or official claim submission system, and it never guarantees coverage or claim approval.

## Key Features

- **Multilingual Voice & Text Input:** Supports Marathi (default), Hindi, and English via `MediaRecorder` + Web Audio silence detection or multiline text input sharing one conversation session.
- **Editable Speech Transcription:** Transcribes spoken audio using Groq `whisper-large-v3` (with a Marathi domain vocabulary prompt) and lets the driver review/edit text before sending.
- **Context-Aware AI Conversation:** Powered by Groq (`openai/gpt-oss-120b`) with Zod-validated structured JSON output, date/time correction handling, and ambiguous-detail clarification.
- **Safety & Emergency Guardrails:** Detects immediate danger in application code (`112` emergency guidance and `safety_pause` blocking report finalization) while excluding negated injury phrases.
- **Incident Completeness, Review & Confirmation:** Tracks 5 essential and 3 optional fields, enforces draft revision consistency, invalidates confirmation on edits, and requires explicit driver confirmation.
- **Export & Local History:** Generates unique `RSA-YYYYMMDD-XXXXXXXX` report references, A4 Devanagari `Print / Save as PDF`, UTF-8 JSON downloads, and optional `localStorage` report history.
- **Granular Failure Recovery:** Retries audio-only on TTS failure, preserves transcripts on conversation failure, handles HTTP `429` `Retry-After` headers, and recovers from browser autoplay blocks.

## Demo

- **Demonstration Video:** *Placeholder — add shareable demo video link (< 5 minutes) before submission.*
- **Application Screenshots:** See [docs/screenshots/README.md](docs/screenshots/README.md) for the screenshot checklist (`01-welcome.png` through `06-mobile-layout.png`).

## How It Works

`Voice input` → `Speech-to-text (Groq Whisper)` → `Editable transcript` → `AI conversation (Groq GPT-OSS)` → `Incident draft` → `Review and confirmation` → `Report generation (Print/PDF & JSON)`

## Architecture

```mermaid
flowchart LR
  User["Driver (Browser)"] -->|"MediaRecorder / Text"| Web["React + Vite Frontend"]
  Web -->|"POST /api/v1/speech/transcribe"| API["Express + Zod Backend"]
  Web -->|"POST /api/v1/conversations/:id/messages"| API
  Web -->|"PATCH /draft & POST /finalize"| API
  Web -->|"POST /api/v1/speech/synthesize"| API
  Web -->|"Confirmed reports (opt-in)"| Local["Browser localStorage"]

  subgraph Backend["Express Backend"]
    API --> Session["In-Memory Session & Report Service"]
    API --> Safety["Safety Guardrails (112)"]
  end

  subgraph External["External Providers"]
    API -->|"HTTPS + Bearer Key"| Whisper["Groq Whisper (whisper-large-v3)"]
    API -->|"HTTPS + Bearer Key"| LLM["Groq LLM (openai/gpt-oss-120b)"]
    API -->|"Python UTF-8 Bridge (stdin/stdout)"| Edge["Edge TTS (edge-tts 7.4.2)"]
  end
```

## Technology Stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend UI | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide React | Mobile-first localized UI (`mr-IN`, `hi-IN`, `en-IN`), A4 print CSS |
| Browser Audio | `MediaRecorder`, Web Audio API, `HTMLAudioElement` | Mic selection, RMS silence detection, MP3 playback |
| Backend API | Node.js 24, Express 4, Zod, Helmet, Multer 2.5 | Validation, rate limiting, session & report lifecycle |
| Speech-to-Text | Groq `whisper-large-v3` | Multilingual transcription (`mr`, `hi`, `en`) |
| Conversation LLM | Groq `openai/gpt-oss-120b` | Contextual follow-ups & structured JSON extraction |
| Text-to-Speech | Python 3.12 + `edge-tts==7.4.2` | Marathi, Hindi, and English MP3 synthesis |
| Testing | Vitest, Supertest, React Testing Library, jsdom | Automated unit, integration, and UI tests |

## Local Setup (Windows PowerShell)

### 1. Prerequisites

- Node.js `>= 22` (verified on `v24.11.0`) and npm (`11.6.1`)
- Python `3.12` (verified on `3.12.10`)
- A Groq API key (configured in `backend/.env`; never commit this file)

### 2. Installation & Startup

```powershell
# 1. Clone the repository (once published)
git clone https://github.com/Atharv-navatre/RickshaSathi-AI.git
cd RickshaSathi-AI

# 2. Install npm workspace dependencies
npm install

# 3. Create isolated Python virtual environment and install Edge TTS
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt

# 4. Configure backend environment variables
Copy-Item backend/.env.example backend/.env
# Edit backend/.env and set GROQ_API_KEY=<your_groq_key>

# 5. Start frontend (localhost:5173) and backend (localhost:3000)
npm run dev
```

### 3. Verification URLs

- **Frontend:** http://localhost:5173
- **Backend Health:** http://localhost:3000/health (`{"status":"ok","service":"rickshasathi-api"}`)
- **Proxied Health:** http://localhost:5173/health

### 4. Troubleshooting

- **Ports 3000 or 5173 occupied:** Stop any existing Node dev server before running `npm run dev`.
- **Groq `model_unavailable` (HTTP 502):** Check your Groq account's available models and set `GROQ_MODEL` in `backend/.env` accordingly (verified working: `openai/gpt-oss-120b`).
- **Silent microphone (`0%` level):** Select the active input device in the microphone dropdown or use the multiline text input fallback.

## Testing

```powershell
npm run typecheck   # Strict TypeScript checks across frontend & backend (0 errors)
npm run lint        # ESLint across frontend & backend (0 errors, 0 warnings)
npm test            # 70/70 tests passing (34 frontend + 36 backend, mocked providers)
npm run build       # Production build (frontend/dist + backend/dist)
```

## Engineering Challenges

1. **Browser Speech API Limitations:** Browser `SpeechRecognition` returned `no-speech` in ~1.35s on Windows 11 and no Marathi `speechSynthesis` voice pack existed. Migrated to `MediaRecorder` + Groq Whisper + Edge TTS.
2. **Environment Loading (`process.cwd()`):** Launching from the repository root skipped `backend/.env` when `dotenv.config()` had no explicit path. Fixed by resolving `BACKEND_ENV_PATH` via `import.meta.url`.
3. **Windows Python UTF-8 Subprocess Encoding:** Without `PYTHONUTF8=1`, Python's text-mode `sys.stdin.read()` used `cp1252` and threw `UnicodeEncodeError` on Devanagari JSON. Fixed using `sys.stdin.buffer.read().decode("utf-8")`, `Buffer.from(..., 'utf8')`, and explicit `PYTHONUTF8=1` / `PYTHONIOENCODING=utf-8`.
4. **Marathi Transcription & Field Routing:** Added a Marathi domain vocabulary `prompt` to Whisper (`mr-IN` only) and updated the LLM system prompt to normalize unambiguous typos and route time expressions to `incidentTime` rather than `additionalNotes`.
5. **Groq Rate Limiting (`429`):** Added `Retry-After` parsing and forwarding without triggering automatic retry storms.

## Real-User Validation

- **Status:** Consent obtained and 7 usability tasks completed with assistance during initial developer-supervised testing; detailed tester feedback, completion time, and correction counts remain **Pending** in [docs/user-testing.md](docs/user-testing.md).

## Security and Privacy

- `GROQ_API_KEY` stays strictly on the backend (`backend/.env`, ignored by Git).
- Audio uploads are bounded (`2 MB`, `20s`, audio MIME allowlist) and processed in memory without intentional permanent disk storage.
- Audio and text are sent to Groq, and assistant text is sent to Edge TTS; external providers operate under their own policies.
- Confirmed reports are saved in browser `localStorage` only when opted in and are never submitted to an insurer.

## Known Limitations

- Occasional Marathi speech recognition inaccuracies in noisy environments.
- Free-tier Groq rate limits (`429`) and external network latency (~2.4s Edge TTS, ~0.8–1.7s Groq).
- `edge-tts` uses an unofficial online service without a production SLA.
- In-memory sessions are lost on backend restart and lack multi-user authentication.
- `localStorage` report history is unencrypted on the device.
- Unresolved `npm audit` advisories: runtime `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5`, breaking `4.x` upgrade) and dev-only `vitest` advisories.
- `injuryStatus: "unknown"` blocks finalization until clarified as `yes` or `no`.

## Future Improvements

- Replace unofficial Edge TTS with an SLA-backed Indian-language TTS provider for production.
- Add Redis session storage, PostgreSQL persistence, and driver authentication for multi-user scale.
- Incorporate genuine external tester feedback from [docs/user-testing.md](docs/user-testing.md).

## Assignment Documentation

- [Architecture](docs/architecture.md)
- [Deployment Guide (Docker + Render)](docs/deployment.md)
- [AI Prompts & Schema](docs/ai-prompts.md)
- [AI Evaluation](docs/ai-evaluation.md)
- [Provider Integration](docs/provider-integration.md)
- [Report Workflow](docs/report-workflow.md)
- [Reliability & Security](docs/reliability-and-security.md)
- [Failure Log](docs/failure-log.md)
- [Real-User Testing](docs/user-testing.md)
- [Submission Checklist](docs/submission-checklist.md)
