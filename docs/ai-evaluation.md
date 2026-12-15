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
