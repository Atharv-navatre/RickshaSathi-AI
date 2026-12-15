# Provider Integration Guide

## Why the Migration from Sarvam to Groq Whisper + Edge TTS Was Chosen

1. **Zero Extra Paid Subscription:** Sarvam AI required a separate `SARVAM_API_KEY` and prepaid credits, which blocked live testing when `SARVAM_API_KEY` was unavailable in the running backend.
2. **Unified Free-Tier Key for STT + LLM:** `GROQ_API_KEY` powers both conversational reasoning (`openai/gpt-oss-120b`) and multilingual speech-to-text (`whisper-large-v3`).
3. **Free Multilingual TTS via Edge TTS:** Python `edge-tts==7.4.2` provides natural neural voices for Marathi (`mr-IN-AarohiNeural`), Hindi (`hi-IN-SwaraNeural`), and Indian English (`en-IN-NeerjaNeural`) without paid credentials.

## Active Provider Contracts

### 1. Groq Whisper STT (`backend/src/providers/groqSpeechProvider.ts`)

- **Endpoint:** `POST https://api.groq.com/openai/v1/audio/transcriptions`
- **Model:** `whisper-large-v3` (configurable via `GROQ_STT_MODEL`)
- **Language Mapping:** `mr-IN → mr`, `hi-IN → hi`, `en-IN → en`
- **Auth:** `Authorization: Bearer $GROQ_API_KEY` (backend-only)
- **Timeout & Retry:** 20s timeout, max 1 transient retry (no retry on 401/403/404/429).

### 2. Edge TTS (`backend/src/providers/edgeTtsProvider.ts` + `backend/python/edge_tts_bridge.py`)

- **Voices Verified Live:** `mr-IN-AarohiNeural` (`mr-IN`), `hi-IN-SwaraNeural` (`hi-IN`), `en-IN-NeerjaNeural` (`en-IN`).
- **Execution:** Node spawns `backend/.venv/Scripts/python.exe` with `shell: false`, writes JSON `{ text, voice, rate }` to `stdin`, reads MP3 bytes from `stdout` (5 MB cap, 15s timeout), and captures diagnostics on `stderr`.
- **Important Production Risk:** `edge-tts` relies on an unofficial online Microsoft Edge speech service and has **no production SLA, rate-limit guarantee, or official commercial support**. For production deployment, replace `EdgeTtsProvider` behind `TtsProvider` with a supported commercial/cloud TTS service (e.g., Azure AI Speech, Google Cloud Text-to-Speech, or Sarvam Bulbul).

### 3. Groq Conversation (`backend/src/providers/groqProvider.ts`)

- **Endpoint:** `POST https://api.groq.com/openai/v1/chat/completions`
- **Account-Verified Models:** `openai/gpt-oss-120b`, `whisper-large-v3`, `whisper-large-v3-turbo` (`llama-3.3-70b-versatile` was not available on the user's Groq account `/openai/v1/models` list).

## Windows Setup & Deployment Notes

- Requires Python 3.12+ with an isolated venv at `backend/.venv` (`pip install -r backend/requirements.txt`).
- `backend/src/config/env.ts` resolves `backend/.env` relative to `import.meta.url`, so launching from either the repo root or `backend/` loads `backend/.env` reliably.
