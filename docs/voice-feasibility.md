# Voice Feasibility & Manual Browser Test Matrix

> **Verification Status:** Initial manual browser test revealed **STT failures across all 3 languages (`no-speech`)**, **Marathi & Hindi TTS failures**, and **recognition/synthesis overlap**. Phase 2.1 lifecycle fixes and diagnostics have been implemented; **manual browser retesting is pending**.

## Recorded Manual Test Results (Pre-Fix)

| Test Case | Browser & OS | Selected Language | Observed Outcome | Status |
| --- | --- | --- | --- | --- |
| Marathi STT | Windows 11 Browser | `mr-IN` | Mic activated; `No speech was detected` error | `FAIL` |
| Marathi TTS | Windows 11 Browser | `mr-IN` | Failed (likely no `mr-IN`/`mr` voice pack) | `FAIL` |
| Hindi STT | Windows 11 Browser | `hi-IN` | Mic activated; `No speech was detected` error | `FAIL` |
| Hindi TTS | Windows 11 Browser | `hi-IN` | Failed (likely no `hi-IN`/`hi` voice pack) | `FAIL` |
| English STT | Windows 11 Browser | `en-IN` | Mic activated; `No speech was detected` error | `FAIL` |
| English TTS | Windows 11 Browser | `en-IN` | Audible English playback worked | `PASS` |
| Text fallback | Windows 11 Browser | `mr-IN` / `hi-IN` / `en-IN` | Typed input submitted and acknowledged | `PASS` |
| Language switching | Windows 11 Browser | `mr-IN` / `hi-IN` / `en-IN` | Language switched cleanly | `PASS` |
| Overlap prevention | Windows 11 Browser | `mr-IN` / `en-IN` | Overlap prevention failed before `onend` fix | `FAIL` |

## Manual Test Phrases (Synthetic Only)

- **Marathi (`mr-IN`):** `काल संध्याकाळी सोलापूरमध्ये माझ्या रिक्षाला एका गाडीने मागून धडक दिली. रिक्षाचा मागचा भाग खराब झाला आहे.`
- **Hindi (`hi-IN`):** `कल शाम मेरी रिक्शा को एक गाड़ी ने पीछे से टक्कर मारी। किसी को चोट नहीं लगी है।`
- **English (`en-IN`):** `Yesterday evening, a car hit my auto-rickshaw from behind in Solapur. The rear part of my vehicle was damaged.`

## Post-Fix Retesting Matrix (Phase 2.1)

| Test Case | Browser & OS | Selected Language | Input / Action | Mic Level Activity? | SpeechRecognition Events | Selected TTS Voice | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Mic Hardware Check | Pending | N/A | Dev Diagnostics → Test Microphone | — | N/A | N/A | `NOT TESTED` |
| Marathi STT | Pending | `mr-IN` | Marathi synthetic phrase | — | — | N/A | `NOT TESTED` |
| Marathi TTS | Pending | `mr-IN` | Dev Diagnostics → Test Voice | N/A | N/A | — | `NOT TESTED` |
| Hindi STT | Pending | `hi-IN` | Hindi synthetic phrase | — | — | N/A | `NOT TESTED` |
| Hindi TTS | Pending | `hi-IN` | Dev Diagnostics → Test Voice | N/A | N/A | — | `NOT TESTED` |
| English STT | Pending | `en-IN` | English synthetic phrase | — | — | N/A | `NOT TESTED` |
| English TTS | Pending | `en-IN` | Dev Diagnostics → Test Voice | N/A | N/A | — | `NOT TESTED` |
| Overlap Prevention | Pending | `en-IN` | Tap mic during TTS / check `onend` before TTS | N/A | — | — | `NOT TESTED` |

## Alternative Speech Provider Strategy (Implemented: Groq Whisper + Edge TTS)

In Phase 3.2, the primary speech pipeline was migrated from Sarvam AI to **Groq Whisper (`whisper-large-v3`)** for STT and **Python `edge-tts==7.4.2`** (`mr-IN-AarohiNeural`, `hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`) for TTS:

- **API / Audio Generation Status:** Verified live for Marathi, Hindi, and English Edge TTS MP3 generation and Groq Whisper transcription on synthetic MP3 audio.
- **Human-Confirmed Audible Playback & Live Microphone Status:** Pending manual browser testing with an active Windows 11 microphone input device.
