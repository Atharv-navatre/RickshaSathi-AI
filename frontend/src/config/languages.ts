import type { LanguageConfig, SupportedLanguageCode } from '../types/voice';

export const DEFAULT_LANGUAGE: SupportedLanguageCode = 'mr-IN';

export const SUPPORTED_LANGUAGES: readonly SupportedLanguageCode[] = [
  'mr-IN',
  'hi-IN',
  'en-IN',
];

export const LANGUAGE_CONFIGS: Record<SupportedLanguageCode, LanguageConfig> = {
  'mr-IN': {
    code: 'mr-IN',
    nativeLabel: 'मराठी',
    englishLabel: 'Marathi',
    greeting:
      'नमस्कार! मी रिक्षासाथी आहे. तुमच्या रिक्षाच्या अपघाताबद्दल मला सांगा.',
    acknowledgment: 'तुम्ही सांगितलेली माहिती मला मिळाली आहे. धन्यवाद.',
    statuses: {
      idle: 'बोलण्यासाठी माइक बटण दाबा किंवा खाली टाइप करा.',
      startingMic: 'मायक्रोफोन सुरू होत आहे...',
      listening: 'ऐकत आहे... कृपया स्पष्ट बोला.',
      processing: 'तुमची माहिती तपासली जात आहे...',
      speaking: 'रिक्षासाथी बोलत आहे...',
      error: 'आवाज प्रक्रियेत अडचण आली.',
    },
    errors: {
      'permission-denied':
        'मायक्रोफोनची परवानगी नाकारली आहे. कृपया ब्राउझर सेटिंग्जमध्ये परवानगी द्या किंवा खाली टाइप करा.',
      'no-microphone':
        'मायक्रोफोन आढळला नाही. कृपया मायक्रोफोन तपासा किंवा खाली टाइप करा.',
      'no-speech':
        'आवाज ऐकू आला नाही. कृपया पुन्हा प्रयत्न करा किंवा खाली टाइप करा.',
      network:
        'स्पीच सेवेसाठी नेटवर्क अडचण आली. कृपया इंटरनेट तपासा किंवा खाली टाइप करा.',
      unsupported:
        'या ब्राउझरमध्ये आवाज ओळखण्याची सुविधा उपलब्ध नाही. कृपया खाली टाइप करा.',
      'unsupported-language':
        'या ब्राउझरमध्ये मराठी आवाज ओळखण्याची सेवा समर्थित नाही. कृपया खाली टाइप करा.',
      aborted: 'ऐकणे थांबवले आहे.',
      unexpected:
        'अपेक्षेबाहेर तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा किंवा खाली टाइप करा.',
      synthesisUnavailable:
        'या ब्राउझरमध्ये आवाज ऐकवण्याची सुविधा उपलब्ध नाही. उत्तर मजकूर स्वरूपात दाखवले आहे.',
      noMatchingVoice:
        'मराठी आवाज (mr-IN / mr) उपलब्ध नाही. उत्तर मजकूर स्वरूपात दाखवले आहे.',
      synthesisFailed:
        'आवाज ऐकवताना अडचण आली. उत्तर मजकूर स्वरूपात वाचू शकता.',
    },
    textPlaceholder: 'येथे मराठीत अपघाताची माहिती टाइप करा...',
    sendLabel: 'पाठवा',
  },
  'hi-IN': {
    code: 'hi-IN',
    nativeLabel: 'हिंदी',
    englishLabel: 'Hindi',
    greeting:
      'नमस्कार! मैं रिक्शासाथी हूँ। अपनी रिक्शा की दुर्घटना के बारे में बताइए।',
    acknowledgment: 'आपकी बताई हुई जानकारी मुझे मिल गई है। धन्यवाद।',
    statuses: {
      idle: 'बोलने के लिए माइक दबाएं या नीचे टाइप करें।',
      startingMic: 'माइक्रोफोन शुरू हो रहा है...',
      listening: 'सुन रहा हूँ... कृपया साफ़ बोलें।',
      processing: 'आपकी जानकारी संभाली जा रही है...',
      speaking: 'रिक्शासाथी बोल रहा है...',
      error: 'आवाज़ की प्रक्रिया में समस्या आई।',
    },
    errors: {
      'permission-denied':
        'माइक्रोफोन की अनुमति नहीं मिली। कृपया ब्राउज़र सेटिंग में अनुमति दें या नीचे टाइप करें।',
      'no-microphone':
        'कोई माइक्रोफोन नहीं मिला। कृपया माइक्रोफोन जांचें या नीचे टाइप करें।',
      'no-speech':
        'कोई आवाज़ सुनाई नहीं दी। कृपया फिर कोशिश करें या नीचे टाइप करें।',
      network:
        'स्पीच सेवा में नेटवर्क समस्या आई। कृपया इंटरनेट जांचें या नीचे टाइप करें।',
      unsupported:
        'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया नीचे टाइप करें।',
      'unsupported-language':
        'इस ब्राउज़र में हिंदी वॉइस पहचान समर्थित नहीं है। कृपया नीचे टाइप करें।',
      aborted: 'सुनना रोक दिया गया।',
      unexpected:
        'तकनीकी समस्या आई। कृपया फिर कोशिश करें या नीचे टाइप करें।',
      synthesisUnavailable:
        'इस ब्राउज़र में स्पीच प्लेबैक उपलब्ध नहीं है। जवाब नीचे लिखा है।',
      noMatchingVoice:
        'हिंदी आवाज़ (hi-IN / hi) उपलब्ध नहीं है। जवाब नीचे लिखा है।',
      synthesisFailed:
        'आवाज़ सुनाने में समस्या आई। आप ऊपर लिखा जवाब पढ़ सकते हैं।',
    },
    textPlaceholder: 'यहाँ हिंदी में दुर्घटना की जानकारी लिखें...',
    sendLabel: 'भेजें',
  },
  'en-IN': {
    code: 'en-IN',
    nativeLabel: 'English',
    englishLabel: 'English',
    greeting:
      'Hello! I am RickshaSathi. Please tell me what happened to your auto-rickshaw.',
    acknowledgment: 'I have received your information. Thank you.',
    statuses: {
      idle: 'Tap the microphone to speak, or type below.',
      startingMic: 'Starting microphone...',
      listening: 'Listening... Please speak clearly.',
      processing: 'Processing your message...',
      speaking: 'RickshaSathi is speaking...',
      error: 'Voice interaction encountered an error.',
    },
    errors: {
      'permission-denied':
        'Microphone permission was denied. Allow microphone access in browser settings or type below.',
      'no-microphone':
        'No microphone was detected. Connect a microphone or type below.',
      'no-speech':
        'No speech was detected. Please try again or type below.',
      network:
        'Speech recognition network error. Check your connection or type below.',
      unsupported:
        'Speech recognition is not supported in this browser. Please type below.',
      'unsupported-language':
        'English (India) speech recognition is not supported by this browser. Please type below.',
      aborted: 'Listening was stopped.',
      unexpected:
        'An unexpected speech error occurred. Please try again or type below.',
      synthesisUnavailable:
        'Speech playback is unavailable in this browser. Response is shown as text.',
      noMatchingVoice:
        'No English voice (en-IN / en) is available on this device. Response is shown as text.',
      synthesisFailed:
        'Speech playback failed. You can read the response in the transcript.',
    },
    textPlaceholder: 'Type what happened in English...',
    sendLabel: 'Send',
  },
};
