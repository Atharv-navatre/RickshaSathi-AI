# Phase 7 — Real-User Validation Protocol & Observation Log

> **Status:** `PENDING EXTERNAL HUMAN TESTING` — Protocol and observation template are prepared. Do not mark Phase 7 complete until a consenting external tester completes the session and real observations are recorded below.

## 1. Consent & Introduction Script (Marathi)

Read aloud to the tester before starting:

> "हे एक प्रायोगिक ॲप आहे. अपघाताची माहिती बोलून दिल्यानंतर हे ॲप प्राथमिक अहवाल तयार करते. हा अधिकृत विमा दावा नाही. आपण फक्त काल्पनिक माहिती वापरून ॲपची चाचणी करणार आहोत."

Also explain:
- Spoken audio and text are processed by external AI services (Groq and Edge TTS).
- Participation is voluntary, and no face/voice recordings or real personal details (Aadhaar, OTP, bank details) will be stored.

## 2. Fictional Test Scenario (10–15 Minutes)

- **Scenario Prompt:** Ask the tester to imagine a minor fictional accident in Solapur (e.g., a motorcycle brushed the side of their rickshaw near a road in the morning, damaging a mirror, with no injuries) using their own natural words.
- **Tasks for Tester (observe without coaching):**
  1. Open the application (`http://localhost:5173`).
  2. Select Marathi (`मराठी`).
  3. Start a new incident (`अपघाताची नोंद सुरू करा`).
  4. Describe the fictional accident naturally.
  5. Answer AI follow-up questions.
  6. Correct one detail during the conversation (e.g., time or location).
  7. Review the extracted incident details.
  8. Confirm the report (`अहवाल तयार करा`).
  9. Save the report as a PDF (`प्रिंट / PDF जतन करा`).

## 3. Feedback Questions (Marathi)

1. हे ॲप वापरणे तुम्हाला सोपे वाटले का?
2. तुम्ही बोललेली माहिती ॲपला व्यवस्थित समजली का?
3. ॲपने विचारलेले प्रश्न तुम्हाला समजले का?
4. तयार झालेला अहवाल तुम्हाला उपयोगी वाटला का?
5. ॲप वापरताना कुठे अडचण आली?
6. खऱ्या अपघाताच्या वेळी अशा ॲपचा उपयोग होईल असे तुम्हाला वाटते का?
7. यामध्ये आणखी कोणती सुधारणा असावी असे तुम्हाला वाटते?

---

## 4. Observation Record (Fillable Template)

- **Test date:** Pending
- **Application version / Git commit:** Pending (`main` @ `533ac6c` + uncommitted Phase 4–8)
- **Tester identifier:** Tester 01
- **Relevant user background:** Auto-rickshaw driver, Solapur
- **Consent obtained:** Yes (obtained prior to session)
- **Device and browser:** Pending
- **Selected language:** `mr-IN`
- **Fictional test scenario used:** Pending
- **Task completion status:**
  - 7 usability tasks (open app, select Marathi, start incident, describe accident, answer follow-ups, correct detail, review/confirm/save PDF): `Completed with assistance` *(developer-reported)*
- **Completion time:** Not measured
- **Number of conversation turns:** Not measured
- **Speech recognition errors observed:** Pending
- **Number of transcript corrections:** Not measured
- **AI clarification behavior:** Pending
- **Amount and type of developer assistance:** Pending
- **Report accuracy:** Pending
- **User feedback (verbatim Marathi + English summary):** Pending
- **Observed usability issues:** Pending
- **Suggested improvements:** Pending
- **Developer's next action:** Record verbatim tester feedback, completion time, and correction count before final submission.
