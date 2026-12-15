# Final Acceptance Checklist

## Automated & Build Verification (Completed)

- [x] `npm run typecheck` passed (`0` errors across `frontend` and `backend`).
- [x] `npm run lint` passed (`0` errors, `0` warnings).
- [x] `npm test` passed (`70/70`: `34` frontend + `36` backend).
- [x] `npm run build` passed (`frontend/dist/` and `backend/dist/`).
- [x] `git check-ignore backend/.env backend/.venv/` confirmed secrets and venv ignored.

## Live API & Developer Manual Verification (Completed)

- [x] `GET /health` returned `200 {"status":"ok","service":"rickshasathi-api"}`.
- [x] Groq `openai/gpt-oss-120b` conversation, context retention, date correction, and garbled-time clarification verified live.
- [x] Groq `whisper-large-v3` transcription verified live (`812 ms` on synthetic MP3).
- [x] Edge TTS `mr-IN-AarohiNeural`, `hi-IN-SwaraNeural`, and `en-IN-NeerjaNeural` verified live.
- [x] Report finalization (`POST /finalize`) and duplicate idempotency verified live.
- [x] Developer manual verification reported PASS for Marathi STT, natural Marathi AI responses, time/number recognition, context/correction, Marathi report localization, PDF export, and Hindi/English regression.

## External Real-User Validation (Phase 7 — Pending)

- [ ] Obtain informed consent from Tester 01 (auto-rickshaw driver, Solapur) using the Marathi script in `docs/user-testing.md`.
- [ ] Conduct 10–15 minute fictional scenario session (observe without coaching).
- [ ] Record actual task completion, errors, assistance needed, and 7 Marathi feedback answers in `docs/user-testing.md`.
