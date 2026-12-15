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
