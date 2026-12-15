# RickshaSathi AI

**Speak. Report. Resolve.**

RickshaSathi AI is a multilingual voice-based incident documentation assistant built for Indian auto-rickshaw drivers who face language barriers and complex paperwork when documenting vehicle accidents.

> **Disclaimer:** RickshaSathi AI is **not** an official insurance claim submission platform. Generating an incident report does not mean an insurer has received, approved, or processed a claim.

## Current Implementation Status

- **Phase 1 (Foundation & Environment):** Complete (`fd4e47c`).
- **Phase 2 & 2.1 (Browser Speech Feasibility & Debugging):** Evaluated; browser-only STT/TTS proved unreliable on Windows 11.
- **Phase 2.2 + Phase 3 + Phase 3.2 (Free Multilingual Voice Pipeline + Groq AI Conversation):** Implemented.
  - **Voice Capture & Silence Detection:** `MediaRecorder` + Web Audio RMS level meter + device selector + silence rejection before upload.
  - **Speech-to-Text (`STT_PROVIDER=groq`):** `POST /api/v1/speech/transcribe` using Groq Whisper (`whisper-large-v3`), mapping `mr-IN → mr`, `hi-IN → hi`, `en-IN → en`.
  - **AI Conversation (`GROQ_MODEL`):** `POST /api/v1/conversations`, `POST /api/v1/conversations/:sessionId/messages`, `DELETE /api/v1/conversations/:sessionId` with Zod-validated structured extraction, context retention, corrections, and `112` emergency safety guardrails.
  - **Text-to-Speech (`TTS_PROVIDER=edge`):** `POST /api/v1/speech/synthesize` using an isolated Python `edge-tts==7.4.2` subprocess (`mr-IN-AarohiNeural`, `hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`).
  - **Optional Sarvam Adapter:** Retained in `backend/src/providers/sarvamProvider.ts` as an explicitly disabled optional provider (no `SARVAM_API_KEY` required).
- **Pending:** Phase 4 (downloadable HTML/PDF & JSON incident reports, explicit confirmation, `localStorage` persistence) and live microphone hardware verification.

## Technology Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4, Lucide React, Web Audio API, `MediaRecorder`, `HTMLAudioElement`
- **Backend:** Node.js (v24.11.0), Express 4, TypeScript, Zod, Helmet, Multer 2.x, Groq REST API, Python 3.12 (`edge-tts==7.4.2`)
- **Testing:** Vitest, Supertest, React Testing Library, jsdom

## Windows Local Setup & Startup

1. Install Node workspace dependencies:
   ```powershell
   npm install
   ```
2. Create the isolated Python virtual environment for Edge TTS:
   ```powershell
   python -m venv backend\.venv
   & "backend\.venv\Scripts\pip.exe" install -r backend\requirements.txt
   ```
3. Configure `backend/.env` (copy from `backend/.env.example`):
   - Set `GROQ_API_KEY`
   - Set `GROQ_MODEL=openai/gpt-oss-120b` (or another JSON-capable model enabled on your Groq account)
   - Keep `STT_PROVIDER=groq`, `GROQ_STT_MODEL=whisper-large-v3`, `TTS_PROVIDER=edge`
4. Start both servers from the repository root:
   ```powershell
   npm run dev
   ```

## Available Commands

- `npm run dev` — Start backend (`localhost:3000`) and frontend (`localhost:5173`)
- `npm run typecheck` — Strict TypeScript checks across both workspaces
- `npm run lint` — ESLint across both workspaces
- `npm test` — Frontend (27 tests) + Backend (29 tests) with mocked providers
- `npm run build` — Production build across both workspaces
