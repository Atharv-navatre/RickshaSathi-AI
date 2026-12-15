# Deployment Guide (Docker + Render Free Plan)

## 1. Architecture Overview

RickshaSathi AI deploys as a **single Docker web service** (`Dockerfile` + `render.yaml`) listening on `0.0.0.0:$PORT` (default `10000` on Render):
- Express serves the built React SPA (`frontend/dist`) and handles `/health` and `/api/v1/*`.
- Python 3 + `edge-tts==7.4.2` run inside an isolated container virtual environment (`/app/backend/.venv/bin/python`) with explicit UTF-8 encoding.
- `NODE_ENV=production` enables `app.set('trust proxy', 1)` so per-IP rate limiting respects Render's single reverse-proxy hop without trusting spoofed `X-Forwarded-For` chains.

## 2. Local Docker Build & Verification

```powershell
# Build image
docker build -t rickshasathi-ai:local .

# Run container locally using backend/.env at runtime (never baked into image)
docker run --rm --env-file backend/.env -e NODE_ENV=production -e PORT=10000 -e EDGE_TTS_PYTHON=/app/backend/.venv/bin/python -p 10000:10000 rickshasathi-ai:local
```

Verify in a second terminal:
```powershell
Invoke-RestMethod -Uri "http://localhost:10000/health"
Invoke-WebRequest -Uri "http://localhost:10000/" -UseBasicParsing | Select-Object StatusCode
```

## 3. Render Deployment Instructions (Blueprint or Manual)

1. Push `main` to `https://github.com/Atharv-navatre/RickshaSathi-AI`.
2. In the Render Dashboard, choose **New + → Blueprint** (using `render.yaml`) or **New + → Web Service** (Docker runtime, branch `main`, plan `Free`, health check `/health`).
3. Set secret environment variables in Render Dashboard (`sync: false` in `render.yaml`):
   - `GROQ_API_KEY` — your Groq API key
   - `DEMO_ACCESS_CODE` — *(recommended for public demos)* a short passphrase required by `/api/v1/speech/*` and `/api/v1/conversations/*` via `x-demo-code`
4. Confirm non-secret environment variables (pre-populated by `render.yaml`):
   - `NODE_ENV=production`, `PORT=10000`
   - `GROQ_MODEL=openai/gpt-oss-120b`, `GROQ_STT_MODEL=whisper-large-v3`
   - `STT_PROVIDER=groq`, `TTS_PROVIDER=edge`
   - `EDGE_TTS_VOICE_MR=mr-IN-AarohiNeural`, `EDGE_TTS_VOICE_HI=hi-IN-SwaraNeural`, `EDGE_TTS_VOICE_EN=en-IN-NeerjaNeural`, `EDGE_TTS_RATE=+0%`
   - `EDGE_TTS_PYTHON=/app/backend/.venv/bin/python`
5. After deploy, verify `https://<your-render-service>.onrender.com/health` returns `{"status":"ok","service":"rickshasathi-api"}` and open `https://<your-render-service>.onrender.com/` to test voice + text + report generation.

## 4. Operational Limitations & Security Notes

- **Cold Starts (Render Free Plan):** Free instances spin down after ~15 minutes of inactivity; the first request after sleep can take 30–60 seconds.
- **Ephemeral In-Memory Sessions:** Container restarts or spin-downs clear active conversation sessions. Confirmed reports saved in browser `localStorage` remain on the user's device.
- **Public Demo Protection:** Set `DEMO_ACCESS_CODE` in Render to prevent unauthorized quota consumption. A global concurrency cap (`6` simultaneous AI/speech requests) and per-IP rate limit (`60 req/min`) are active.
- **Remaining Dependency Advisories:** `zod <4.6.6` (`GHSA-mrhx-c7xc-m3w5`) remains unresolved without a breaking `4.x` upgrade; do not treat this prototype as production-ready.
