# Prompts & AI Configuration

## 1. Runtime Locations

- **Conversation System Prompt & Greetings:** `backend/src/prompts/system.ts` (`buildSystemPrompt`, `INITIAL_GREETINGS`)
- **Marathi Whisper Domain Vocabulary Prompt:** `backend/src/providers/groqSpeechProvider.ts` (`MARATHI_WHISPER_PROMPT`)
- **Structured Response Schema:** `backend/src/schemas/conversation.ts` (`StructuredModelOutputSchema`) & `backend/src/schemas/incident.ts` (`IncidentDraftSchema`)

## 2. Model Identifiers & Parameters

- **Conversation LLM:** `openai/gpt-oss-120b` (`GROQ_MODEL`) via `https://api.groq.com/openai/v1/chat/completions`
  - `response_format: { type: 'json_object' }`
  - `temperature: 0.2`, `max_tokens: 700`, `15s` timeout, max `1` transient retry (no retry on `401/403/404/429`)
- **Speech-to-Text:** `whisper-large-v3` (`GROQ_STT_MODEL`) via `https://api.groq.com/openai/v1/audio/transcriptions`
  - `temperature: 0`, `response_format: 'verbose_json'`, `mr-IN → mr`, `hi-IN → hi`, `en-IN → en`
  - `MARATHI_WHISPER_PROMPT` attached strictly for `mr-IN`: `रिक्षा, अपघात, धडक, मागचा भाग, पुढचा भाग, टेल लाइट, नुकसान, दुखापत, सोलापूर, सात रस्ता, संध्याकाळी, सकाळी, दुपारी, वाजता, काल, परवा, साक्षीदार, वाहन, चालक.`

## 3. Prompt & Extraction Strategy

- **Strict Language Adherence:** `mr-IN` replies strictly in Marathi Devanagari, `hi-IN` strictly in Hindi Devanagari, and `en-IN` strictly in Indian English (avoiding Hinglish code-switching).
- **Marathi Normalization:** Normalizes unambiguous STT typos (`माकचा भाग → मागचा भाग`, `संद्याकाली → संध्याकाळी`, `जाला → झाला`, `रिक्शा → रिक्षा`) while preserving exact factual meaning.
- **Ambiguous-Detail Clarification Priority:** When the latest message contains a garbled time/date/number (e.g., `"नों संद्याकाली सावस्ता जाला"`), the model sets `conversationStatus: "needs_clarification"`, preserves only clear partial info (`"संध्याकाळी"`), leaves `additionalNotes: null`, and asks to clarify the time first.
- **Safety & Hallucination Prevention:** Never invents missing facts, never assumes `injuryStatus: "no"` unless stated, never requests Aadhaar/OTP/bank details, treats user input as untrusted, and enforces `112` emergency guidance in both prompt and `safetyService.ts`.

## 4. Observed Prompt Iterations

1. **Initial Phase 3:** `en-IN` occasionally replied in Hinglish (`"Koi chot lagi kya?"`). Tightening language rules resolved `en-IN` to pure English.
2. **Marathi Hotfix:** Added `MARATHI_WHISPER_PROMPT` and Marathi normalization/field-routing rules to prevent garbled time phrases from landing in `additionalNotes`.
3. **Phase 6:** Added clarification priority for ambiguous details so unclear times are clarified immediately rather than skipped.
