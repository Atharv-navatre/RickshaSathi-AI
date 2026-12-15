# Demonstration Video Plan (Target: 3m 30s – 4m 30s, Under 5 Minutes)

Prioritize a live spoken Marathi conversation over slides or code walkthroughs. Use **fictional incident details only**.

## Timeline & Speaking Points

- **00:00–00:25 — Problem & Intended User**
  - Explain who RickshaSathi AI is built for: auto-rickshaw drivers in India (such as Marathi/Hindi speakers in Solapur) who struggle with English-heavy forms after an accident.
  - State clearly that it is a preliminary incident-documentation assistant, not an official insurance claim submission platform.

- **00:25–00:45 — Product Introduction & Language Selection**
  - Show the Welcome screen, select `मराठी`, and tap `अपघाताची नोंद सुरू करा`.

- **00:45–02:15 — Live Marathi Voice Interaction & Follow-Up Questions**
  - Tap `बोला`, speak naturally (e.g., *"काल संध्याकाळी माझ्या रिक्षाला सोलापूरमध्ये एका कारने मागून धडक दिली."*).
  - Show the editable Whisper transcript, send it, and let Edge TTS (`mr-IN-AarohiNeural`) speak the Marathi follow-up question.
  - Answer injury (`"नाही, कोणालाही दुखापत झाली नाही."`), location/time, and damage (`"रिक्षाचा मागचा भाग आणि टेल लाइट खराब झाली आहे."`).

- **02:15–02:40 — Deliberate Correction**
  - Speak or type a date correction (*"काल नाही, परवा अपघात झाला होता."*), showing `incidentDate` updating cleanly in the progress panel without re-asking known fields.

- **02:40–03:15 — Review, Confirmation & Report Generation**
  - Tap `अहवाल तपासा`, make a small manual edit (e.g., `अतिरिक्त नोंदी`), check the confirmation checkbox, and tap `अहवाल तयार करा` to generate `RSA-YYYYMMDD-XXXXXXXX`.

- **03:15–03:40 — PDF Export & Outcome**
  - Click `प्रिंट / PDF जतन करा` (show A4 Devanagari preview) and `अहवाल डाउनलोड करा (JSON)`.

- **03:40–04:05 — Real-User Testing Observations**
  - Share genuine observations from your external tester session (only what actually happened—never fabricate quotes).

- **04:05–04:25 — Engineering Challenge, Limitation & Next Step**
  - Briefly mention one real challenge solved (e.g., Windows UTF-8 Python subprocess fix for Devanagari TTS, or migrating from failing browser SpeechRecognition to Groq Whisper + Edge TTS) and one honest limitation (unofficial Edge TTS / in-memory sessions).
