# Reliability, Security & Scaling Architecture

## 1. Security Controls (Current Prototype)

- **API Key Isolation:** `GROQ_API_KEY` resides exclusively in `backend/.env` (ignored by Git via `.gitignore`). Frontend uses relative `/api/v1/*` and `/health` paths via Vite proxy; production `frontend/dist/` contains zero backend credentials.
- **HTTP Hardening:** `helmet()`, `app.disable('x-powered-by')`, `64 KB` JSON body limit, `2 MB` multipart audio limit (`multer` 2.5.0 memory storage), audio MIME allowlist, and per-IP sliding-window rate limiting (`60 req/min` on `/api/v1/*`).
- **Python Subprocess Isolation:** `EdgeTtsProvider` spawns `backend/.venv/Scripts/python.exe` with `shell: false`, explicit UTF-8 `Buffer` over `stdin`, `PYTHONUTF8=1` / `PYTHONIOENCODING=utf-8`, `15s` timeout with `proc.kill()`, and a `5 MB` stdout cap. User text is never interpolated into shell commands.
- **Input & Output Validation:** Every API request and every LLM JSON response is validated with Zod. Error responses omit stack traces and credentials.
- **Safety & Finalization Boundaries:** `safetyService.ts` enforces `112` emergency guidance and `safety_pause` in application code (with negated-injury exclusions). `ReportService` enforces `confirmed: true`, `expectedRevision` conflict checks, `safety_pause` blocking, and idempotency.

## 2. Prototype Limitations & Privacy Trade-Offs

- **Session IDs as Bearer Capabilities:** No user authentication exists in this MVP. Anyone holding a `sessionId` UUID can read/append/finalize that session until it expires (30-minute inactivity TTL, max 100 sessions).
- **Ephemeral In-Memory Sessions:** Sessions are stored in a Node.js `Map` and are lost on backend restart.
- **Browser `localStorage`:** Confirmed reports saved locally (`rickshasathi.confirmedReports.v1`) are **not encrypted** by the application and are not synced to any insurer or cloud account. Users can uncheck local saving before finalizing or delete/clear saved reports on shared devices.
- **External Providers:** Audio and conversation text are processed by Groq; assistant text is processed by Edge TTS (unofficial service without a production SLA). This application does not claim external providers have zero data retention.

## 3. Scaling to 1,000 Users (Architecture Roadmap)

> Note: **1,000 registered users** (occasional daily traffic) differs sharply from **1,000 simultaneous active users** (concurrent audio/LLM streams). The current single-node in-memory prototype does **not** support 1,000 concurrent users.

To support 1,000+ users reliably in production:
1. **Stateless Backend + Shared Session Store:** Move `SessionService` from in-memory `Map` to Redis with TTL and distributed turn locks.
2. **Durable Report Storage:** Persist finalized reports in PostgreSQL with encryption at rest and TLS in transit.
3. **Authentication & Authorization:** Add phone/OTP or driver identity auth so sessions and reports are scoped to authenticated users, not bearer UUIDs.
4. **Per-User Quotas & Queued Speech:** Enforce per-user rate limits, provider concurrency caps, and background queues for heavy audio workloads.
5. **Production TTS Replacement:** Replace unofficial `edge-tts` with a commercial SLA-backed Indian-language TTS provider (e.g., Azure AI Speech, Google Cloud TTS, or Sarvam Bulbul).
6. **Observability, Retention & Load Testing:** Add structured logs (without PII/raw audio), automated data retention policies, backup/recovery, and k6/Locust load testing.
