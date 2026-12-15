# RickshaSathi AI

**Speak. Report. Resolve.**

RickshaSathi AI is a multilingual voice-based incident documentation assistant built for Indian auto-rickshaw drivers who face language barriers and complex paperwork when documenting vehicle accidents.

> **Disclaimer:** RickshaSathi AI is **not** an official insurance claim submission platform. Generating an incident report does not mean an insurer has received, approved, or processed a claim.

## Current Implementation Status

- **Phase 1 (Project Foundation & Environment Setup):** Implemented.
  - Monorepo workspace (`frontend/` and `backend/`) with strict TypeScript.
  - Backend `GET /health` endpoint with Helmet security headers, JSON size limit, Zod environment validation, and graceful shutdown.
  - Frontend branded shell with real backend health check via Vite same-origin proxy.
- **Pending (Future Phases):** Voice feasibility testing (Web Speech API / Speech Synthesis), Groq AI provider integration, multi-turn incident extraction, report generation (HTML/PDF & JSON), and external user testing.

## Technology Stack

- **Frontend:** React 19, Vite 6, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, ESLint
- **Backend:** Node.js (v24.11.0), Express 4, TypeScript, Zod, dotenv, Helmet
- **Testing:** Vitest, Supertest
- **Monorepo:** npm workspaces (`frontend`, `backend`), `concurrently`

## Local Installation

```powershell
# From repository root (D:\Company PR_Tasks\RickshaSathi-AI)
npm install
```

Optional: copy `backend/.env.example` to `backend/.env` if you want to customize `PORT` or `NODE_ENV`. A `GROQ_API_KEY` is **not** required in Phase 1.

## Available Commands

Run from the repository root:

- `npm run dev` — Start backend (`localhost:3000`) and frontend (`localhost:5173`) concurrently
- `npm run build` — Build both workspaces
- `npm run typecheck` — Run strict TypeScript checks across both workspaces
- `npm run lint` — Run ESLint across both workspaces
- `npm test` — Run backend Vitest suite

## Development URLs

- **Frontend:** http://localhost:5173
- **Backend Health:** http://localhost:3000/health
- **Proxied Health (via Vite):** http://localhost:5173/health

## Current Limitations

- Voice input (Web Speech API) and spoken output (Speech Synthesis API) are not yet implemented.
- No AI/LLM conversation or incident extraction is active in Phase 1.
- No report download or `localStorage` persistence is implemented yet.
