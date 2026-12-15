# Incident Report Workflow (Phase 4 & Phase 5)

## 1. Incident Schema

- **Essential Fields (5):** `incidentDate`, `incidentLocation`, `incidentDescription`, `vehicleDamage`, `injuryStatus` (`yes | no | unknown`).
- **Optional Fields (3):** `incidentTime`, `otherVehicleInvolved` (`yes | no | unknown`), `additionalNotes`.
- Approximate dates/times (e.g., `"परवा"`, `"संध्याकाळी सहा वाजता"`) are preserved as spoken.

## 2. Completeness Rules

- Implemented identically in `backend/src/schemas/incident.ts` and `frontend/src/utils/incidentCompleteness.ts` (`evaluateIncidentCompleteness`).
- Valid negative answers (`injuryStatus: "no"`, `otherVehicleInvolved: "no"`) count as completed.
- Unanswered tri-state fields remain `"unknown"` and are never silently converted to `"no"`.
- Report review unlocks when all 5 essential fields are completed (`isEligibleForReview === true`).

## 3. Draft Correction & Revisions

- `PATCH /api/v1/conversations/:sessionId/draft` updates the authoritative session draft, checks `expectedRevision === session.draftRevision` (`409 revision_conflict` on stale view), and increments `draftRevision`.
- Future AI turns read the updated draft in `buildSystemPrompt`.
- Editing any field in `IncidentReview` immediately clears the confirmation checkbox.

## 4. Explicit Confirmation & Finalization

- `POST /api/v1/conversations/:sessionId/finalize` requires `{ expectedRevision, confirmed: true, language }`.
- Blocked if `safetyStatus === 'immediate_danger'` or `conversationStatus === 'safety_pause'` (`409 safety_pause_active`), or if essential fields are missing (`400 incomplete_incident_draft`).
- Generates `RSA-YYYYMMDD-XXXXXXXX` (Asia/Kolkata date + 4-byte `crypto.randomBytes` hex) and `reportId` (UUID v4).

## 5. Idempotency & Revisions

- Repeated `finalize` requests for the same `draftRevision` return the identical immutable `FinalizedIncidentReport` snapshot (`200 OK`).
- Editing the draft after finalization and re-finalizing produces a new `referenceNumber` marked `isRevised: true` with `previousReferenceNumber`.

## 6. Print / Save as PDF & JSON Export

- **Print / Save as PDF:** Uses `window.print()` with `@media print` A4 portrait CSS (`@page { size: A4 portrait; margin: 14mm; }`), hiding navigation/voice controls (`data-print-hidden="true"`) and rendering `PrintableIncidentReport` (`data-print-report="true"`) with Devanagari support.
- **JSON Export:** Uses `Blob` + `URL.createObjectURL` to download `RickshaSathi-RSA-YYYYMMDD-XXXXXXXX.json` containing schema version, reference, confirmation, confirmed details, and disclaimer (no API keys, raw audio, or transcripts).

## 7. Local Report History & Privacy

- Stored in `localStorage` under `rickshasathi.confirmedReports.v1` (max 20 reports, newest first, runtime-validated, corrupted entries skipped, duplicate prevention by `reportId`/`referenceNumber`).
- Unconfirmed drafts and raw audio are never persisted. Shared-device privacy warning is shown in `ReportHistory`.

## 8. Manual Acceptance Checklist (Next Real-User Testing Phase)

- [ ] Verify responsive layout at 360px, 390px, 768px, 1024px, and 1440px in Chrome/Edge.
- [ ] Verify Marathi, Hindi, and English voice + text flows end-to-end in the browser.
- [ ] Verify `Print / Save as PDF` produces a clean A4 Devanagari PDF without clipped sections.
- [ ] Verify downloaded JSON opens with readable Marathi/Hindi Unicode text.
- [ ] Verify saved report history persists across browser refresh and delete/clear confirmations work.
- [ ] Conduct at least one genuine external user test and record observations in `docs/user-testing.md`.
