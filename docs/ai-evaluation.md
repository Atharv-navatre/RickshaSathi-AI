# AI Evaluation Report

## Model & Prompt Configuration

- **Provider:** Groq (`https://api.groq.com/openai/v1/chat/completions`)
- **Verified Account Model:** `openai/gpt-oss-120b` (`response_format: { type: 'json_object' }`, `temperature: 0.2`, `max_tokens: 700`). Note: `llama-3.3-70b-versatile` returned `model_unavailable` (HTTP 404 / not in `/openai/v1/models` for this account).
- **System Prompt (`backend/src/prompts/system.ts`):** Enforces strict language adherence (`mr-IN` Marathi Devanagari, `hi-IN` Hindi Devanagari, `en-IN` pure Indian English without Hinglish), concise 1–2 sentence responses, single follow-up question per turn, `112` safety priority, no invented facts, and JSON-only structured output.

## Live Evaluation Results (Phase 3.2, Synthetic Data, 2026-12-15)

### 1. Edge TTS (`edge-tts==7.4.2`)

| Language | Voice | Observed Latency | Generated MP3 Size | Audible Playback |
| --- | --- | --- | --- | --- |
| Marathi (`mr-IN`) | `mr-IN-AarohiNeural` | `3791 ms` | `38,448 bytes` | Pending manual browser playback |
| Hindi (`hi-IN`) | `hi-IN-SwaraNeural` | `2963 ms` | `24,624 bytes` | Pending manual browser playback |
| English (`en-IN`) | `en-IN-NeerjaNeural` | `3975 ms` | `32,112 bytes` | Pending manual browser playback |

### 2. Groq Whisper STT (`whisper-large-v3`) using Synthetic Generated MP3

| Language | Observed Latency | Recognized Transcript | Notes |
| --- | --- | --- | --- |
| Marathi (`mr-IN`) | `1242 ms` | `"काल संध्याकाली सोलापूर मधे माझा रिक्षाला एका गाडीने मागुन धर्क दिली।"` | Minor spelling variance (`संध्याकाली`, `धर्क`), intent preserved |
| English (`en-IN`) | `370 ms` | `"Yesterday evening a car hit my auto rickshaw from behind in Solapur."` | Exact match |

### 3. Groq Conversation (`openai/gpt-oss-120b`)

| Turn | Language | Latency | Extracted / Updated Fields | Observed `assistantMessage` |
| --- | --- | --- | --- | --- |
| Turn 1 | `mr-IN` | `1744 ms` | `incidentDate: "काल"`, `incidentLocation: "सोलापूर"` | `"कोणाला जखम झाली का?"` |
| Turn 2 Correction | `mr-IN` | `1113 ms` | `incidentDate: "परवा"`, `injuryStatus: "no"` | `"गाडीला किती नुकसान झाले?"` |
| Turn 1 | `hi-IN` | `1518 ms` | `injuryStatus: "no"` | `"समझ गया, टक्कर की जगह बताइए।"` |
| Turn 1 | `en-IN` | `1020 ms` | `vehicleDamage: "Rear bumper damaged"` | `"Was anyone injured in the accident?"` |

> **Note:** Synthetic MP3 STT verification proves Groq Whisper API integration works on spoken audio; it does **not** prove the user's Windows 11 microphone hardware is working.

## Live E2E Conversation & Report Finalization (Phase 4 + Phase 5, 2026-12-15)

- **Marathi 5-Turn Flow (`openai/gpt-oss-120b`):**
  - Turn 1 (`1652 ms`): `3/5` essential fields -> `"समजलं, कोणाला जखम झाली आहे का?"`
  - Turn 2 (`1124 ms`): `4/5` -> `"रिक्षाच्या नुकसानीबद्दल काही माहिती आहे का?"`
  - Turn 3 (`1208 ms`): `4/5` -> `"रिक्षाला किती नुकसान झाले आहे, कृपया थोडक्यात सांगा."`
  - Turn 4 (`1949 ms`): `5/5` -> `"सर्व माहिती नोंदवली आहे; कृपया तपासून बघा आणि इतर काही जोडायचे असल्यास सांगा."`
  - Turn 5 Date Correction (`1431 ms`): Updated `incidentDate` from `"काल"` to `"परवा"`, preserved location `"सात रस्ता"`, time `"संध्याकाळी सहा वाजता"`, damage, `injuryStatus: "no"`, `otherVehicleInvolved: "yes"`.
  - `PATCH /draft` (`200 OK`): Revision incremented `6 -> 7`.
  - `POST /finalize` (`200 OK`): Generated `RSA-20261215-FCB049A6`; duplicate `POST /finalize` returned the exact same `reportId`.
- **Hindi 1-Turn (`2213 ms`):** `"समझ गया, कोई चोट नहीं लगी। कृपया बताइए, टक्कर कहाँ हुई?"` (`injuryStatus: "no"`).
- **English 1-Turn (`1323 ms`):** `"Got it. Could you tell me the approximate time it happened, like around what hour?"` (`injuryStatus: "no"`).

## Marathi Accuracy & Localization Hotfix Evaluation (2026-12-15)

- **Whisper STT (`groqSpeechProvider.ts`):** Added `MARATHI_WHISPER_PROMPT` domain vocabulary (used strictly for `mr-IN`, `temperature=0`, `/audio/transcriptions`). Real microphone Marathi accuracy requires manual browser testing.
- **5-Turn Marathi Conversation (`openai/gpt-oss-120b`):**
  - Turn 1 (`"काल संध्याकाळी ..."`): `incidentTime: "संध्याकाळी"`, `additionalNotes: null`.
  - Turn 3 (`"अपघात सात रस्ता येथे संध्याकाळी सहा वाजता झाला."`): `incidentTime: "संध्याकाळी सहा वाजता"`, `additionalNotes: null`.
  - Turn 4 (`"रिक्षाचा मागचा भाग आणि टेल लाइट खराब झाली आहे."`): `vehicleDamage` extracted cleanly, `additionalNotes: null`.
  - Turn 5 (`"काल नाही, परवा अपघात झाला होता."`): `incidentDate` updated to `"परवा"`, all other fields preserved.
- **Garbled Transcript Test (`"नों संद्याकाली सावस्ता जाला"`):**
  - Returned `incidentTime: "संध्याकाळी"` (did not fabricate `"सहा वाजता"`), `additionalNotes: null`, and asked a concise Marathi follow-up (`"अपघात कोणत्या तारखेला झाला?"`).

## Phase 6 Performance & Clarification Measurements (2026-12-15)

- **Test Conditions:** Local Windows 11 machine (`localhost:3000`), single-user sequential synthetic requests.
- **Measured Latencies:**
  - **Edge TTS (`mr-IN-AarohiNeural`, 2 samples):** `2423 ms` (`2488 ms` wall), `2470 ms` (`2473 ms` wall) — avg `2446.5 ms`, min `2423 ms`, max `2470 ms`.
  - **Groq Whisper (`whisper-large-v3`, 1 synthetic MP3 sample):** `812 ms` (`835 ms` wall), recognized `"नमस्कार, मी रिक्षा साथी आहे."`.
  - **Groq Conversation (`openai/gpt-oss-120b`, garbled-time test):** `1716 ms` (`1722 ms` wall), `conversationStatus: "needs_clarification"`, `incidentTime: "संध्याकाळी"`, `additionalNotes: null`, response: `"अपघात संध्याकाळी नेमका किती वाजता झाला होता?"`.
  - **Report Finalization (`POST /finalize`, 1 sample):** `23 ms` wall (`RSA-20261215-5DF36328`).
- **Frontend Production Bundle:** `index.html` `0.54 kB`, CSS `26.34 kB` (`5.83 kB` gzip), JS `342.67 kB` (`97.15 kB` gzip).
- **Requests per Voice Turn:** 3 backend calls (`transcribe` -> `messages` -> `synthesize`), or 2 for typed turns (`messages` -> `synthesize`).
