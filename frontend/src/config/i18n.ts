import type { SupportedLanguageCode } from '../types/voice';

export interface UiStrings {
  tagline: string;
  savedReportsButton: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  startReporting: string;
  viewSavedReports: string;
  privacyNotice: string;
  appDisclaimer: string;
  voiceOn: string;
  muted: string;
  newConversation: string;
  confirmDiscardNew: string;
  startGuided: string;
  tapToSpeak: string;
  micUnsupported: string;
  stopAndSend: string;
  cancel: string;
  playResponse: string;
  stopSpeaking: string;
  replayResponse: string;
  editTranscriptLabel: string;
  sendMessage: string;
  reRecord: string;
  states: {
    idle: string;
    requesting_permission: string;
    recording: string;
    transcribing: string;
    reviewing_transcript: string;
    thinking: string;
    generating_audio: string;
    speaking: string;
    recoverable_error: string;
  };
  progress: {
    title: string;
    essentialCompleted: string;
    readyForReview: string;
    safetyPause: string;
    collecting: string;
    missingHelp: string;
    reviewReport: string;
    emergencyHeading: string;
    emergencyBody: string;
  };
  fields: {
    incidentDate: string;
    incidentTime: string;
    incidentLocation: string;
    incidentDescription: string;
    vehicleDamage: string;
    injuryStatus: string;
    otherVehicleInvolved: string;
    additionalNotes: string;
  };
  triState: {
    yes: string;
    no: string;
    unknown: string;
  };
  pendingValue: string;
  review: {
    heading: string;
    subheading: string;
    returnToConversation: string;
    saveChanges: string;
    savedSuccess: string;
    confirmationStatement: string;
    saveLocallyLabel: string;
    generateReport: string;
    generating: string;
    validationMissing: string;
    safetyBlocked: string;
  };
  success: {
    heading: string;
    referenceLabel: string;
    createdLabel: string;
    revisedBadge: string;
    printPdf: string;
    pdfHint: string;
    downloadJson: string;
    viewFullReport: string;
    hideFullReport: string;
    startNewIncident: string;
    savedReports: string;
    nextStepsTitle: string;
    nextStepsBody: string;
  };
  reportDoc: {
    title: string;
    reference: string;
    createdAt: string;
    language: string;
    revisedFrom: string;
    confirmationHeading: string;
    confirmedStatus: string;
    disclaimer: string;
  };
  history: {
    heading: string;
    backToApp: string;
    empty: string;
    sharedDeviceWarning: string;
    view: string;
    print: string;
    json: string;
    delete: string;
    confirmDelete: string;
    clearAll: string;
    confirmClearAll: string;
  };
}

export const UI_STRINGS: Record<SupportedLanguageCode, UiStrings> = {
  'mr-IN': {
    tagline: 'बोला. नोंद करा. मार्ग काढा.',
    savedReportsButton: 'जतन केलेले अहवाल',
    welcomeTitle: 'काय झाले ते आम्हाला सांगा. आम्ही तुम्हाला अपघात अहवाल तयार करण्यात मदत करू.',
    welcomeSubtitle:
      'तुमच्या रिक्षाच्या अपघाताची माहिती मराठी, हिंदी किंवा इंग्रजीतून बोलून किंवा टाइप करून नोंदवा.',
    startReporting: 'अपघाताची नोंद सुरू करा',
    viewSavedReports: 'जतन केलेले अहवाल पहा',
    privacyNotice:
      'नोंदवलेला आवाज आणि संभाषण मजकूर Groq द्वारे प्रक्रिया केला जातो. सहाय्यकाचा मजकूर Edge TTS सेवेकडे पाठवला जातो. आम्ही कच्चा आवाज कायमस्वरूपी साठवत नाही. पुष्टी केलेले अहवाल फक्त या डिव्हाइसवर जतन केले जातात. कृपया आधार क्रमांक, OTP किंवा बँक माहिती देऊ नका.',
    appDisclaimer:
      'महत्त्वाची सूचना: रिक्षासाथी AI हा अपघात माहिती नोंदवण्याचा सहाय्यक आहे, अधिकृत विमा दावा सादर करण्याचे व्यासपीठ नाही. अहवाल तयार करणे म्हणजे विमा कंपनीने दावा स्वीकारला किंवा मंजूर केला असा अर्थ होत नाही.',
    voiceOn: 'आवाज सुरू',
    muted: 'म्यूट',
    newConversation: 'नवीन संभाषण',
    confirmDiscardNew: 'सध्याचा मसुदा पुष्टी झालेला नाही. नवीन संभाषण सुरू करायचे का?',
    startGuided: 'मार्गदर्शित संभाषण सुरू करा',
    tapToSpeak: 'बोला',
    micUnsupported: 'माइक उपलब्ध नाही',
    stopAndSend: 'थांबवा आणि पाठवा',
    cancel: 'रद्द करा',
    playResponse: 'उत्तर ऐका',
    stopSpeaking: 'बोलणे थांबवा',
    replayResponse: 'आवाज पुन्हा ऐकण्याचा प्रयत्न करा',
    editTranscriptLabel: 'ओळखलेला मजकूर (पाठवण्यापूर्वी दुरुस्त करू शकता)',
    sendMessage: 'संदेश पाठवा',
    reRecord: 'पुन्हा रेकॉर्ड करा',
    states: {
      idle: 'बोलण्यासाठी माइक दाबा किंवा खाली टाइप करा.',
      requesting_permission: 'मायक्रोफोन परवानगी मागितली जात आहे...',
      recording: 'तुमचा आवाज रेकॉर्ड होत आहे.',
      transcribing: 'तुमचा आवाज मजकुरात बदलला जात आहे...',
      reviewing_transcript: 'खालील ओळखलेला मजकूर तपासा आणि पाठवा.',
      thinking: 'माहिती समजून घेत आहे.',
      generating_audio: 'बोललेले उत्तर तयार होत आहे...',
      speaking: 'रिक्षासाथी बोलत आहे...',
      recoverable_error: 'पुढे जाण्यासाठी कृपया खालील पर्याय वापरा.',
    },
    progress: {
      title: 'अहवाल प्रगती',
      essentialCompleted: 'आवश्यक माहिती पूर्ण',
      readyForReview: 'तपासणीसाठी तयार',
      safetyPause: 'सुरक्षा प्राधान्य',
      collecting: 'माहिती गोळा करत आहे',
      missingHelp: 'अहवाल तपासणीसाठी ही आवश्यक माहिती द्या:',
      reviewReport: 'अहवाल तपासा',
      emergencyHeading: 'आपत्कालीन प्राधान्य:',
      emergencyBody:
        'कोणाला गंभीर दुखापत झाली असल्यास किंवा धोका असल्यास कृपया प्रथम 112 वर कॉल करा.',
    },
    fields: {
      incidentDate: 'अपघाताची तारीख',
      incidentTime: 'अपघाताची अंदाजे वेळ',
      incidentLocation: 'अपघाताचे ठिकाण',
      incidentDescription: 'अपघाताचे वर्णन',
      vehicleDamage: 'रिक्षाचे झालेले नुकसान',
      injuryStatus: 'कोणाला दुखापत झाली का?',
      otherVehicleInvolved: 'इतर वाहनाचा सहभाग',
      additionalNotes: 'अतिरिक्त नोंदी',
    },
    triState: {
      yes: 'होय',
      no: 'नाही',
      unknown: 'माहित नाही / अनिश्चित',
    },
    pendingValue: 'अपूर्ण',
    review: {
      heading: 'अपघात तपशील तपासा आणि दुरुस्त करा',
      subheading:
        'सर्व माहिती बरोबर असल्याची खात्री करा. आवश्यक असल्यास तुम्ही कोणताही तपशील बदलू शकता.',
      returnToConversation: 'संभाषणाकडे परत जा',
      saveChanges: 'बदल जतन करा',
      savedSuccess: 'तुमचे बदल मसुद्यात जतन झाले आहेत.',
      confirmationStatement:
        'मी हे सर्व तपशील तपासले आहेत आणि माझ्या माहितीनुसार ते अचूक असल्याची पुष्टी करतो.',
      saveLocallyLabel:
        'हा पुष्टी केलेला अहवाल या ब्राउझरवर जतन करा (सामायिक डिव्हाइस असल्यास बंद ठेवू शकता).',
      generateReport: 'अहवाल तयार करा',
      generating: 'अहवाल तयार होत आहे...',
      validationMissing: 'कृपया अहवाल तयार करण्यापूर्वी आवश्यक माहिती भरा.',
      safetyBlocked:
        'आपत्कालीन सुरक्षा सूचना सक्रिय आहे. प्रथम सुरक्षिततेची खात्री करा आणि दुखापत स्थिती तपासा.',
    },
    success: {
      heading: 'तुमचा अपघात अहवाल तयार आहे.',
      referenceLabel: 'अहवाल संदर्भ क्रमांक',
      createdLabel: 'तयार केलेली वेळ',
      revisedBadge: 'सुधारित अहवाल',
      printPdf: 'प्रिंट / PDF जतन करा',
      pdfHint:
        'PDF जतन करण्यासाठी प्रिंट डायलॉगमध्ये "Save as PDF" निवडा आणि स्वच्छ पानासाठी "Headers and footers" बंद करा.',
      downloadJson: 'अहवाल डाउनलोड करा (JSON)',
      viewFullReport: 'संपूर्ण अहवाल पहा',
      hideFullReport: 'अहवाल लपवा',
      startNewIncident: 'नवीन अपघात नोंदवा',
      savedReports: 'जतन केलेले अहवाल',
      nextStepsTitle: 'पुढील पायऱ्या',
      nextStepsBody:
        'हा प्राथमिक अहवाल स्वतःच्या नोंदीसाठी PDF किंवा JSON स्वरूपात जतन करा. अधिकृत विमा दाव्यासाठी तुमच्या विमा कंपनीच्या अधिकृत प्रक्रियेचा वापर करा.',
    },
    reportDoc: {
      title: 'रिक्षासाथी AI — प्राथमिक अपघात अहवाल',
      reference: 'संदर्भ क्रमांक',
      createdAt: 'अहवाल तयार केल्याची तारीख व वेळ',
      language: 'निवडलेली भाषा',
      revisedFrom: 'मागील संदर्भ क्रमांकाची सुधारित आवृत्ती',
      confirmationHeading: 'चालकाची पुष्टी',
      confirmedStatus: 'चालकाने तपशीलांची पुष्टी केली आहे.',
      disclaimer:
        'हा अहवाल वापरकर्त्याने दिलेल्या आणि पुष्टी केलेल्या माहितीवर आधारित प्राथमिक सारांश आहे. हा अधिकृत विमा दावा, पोलीस अहवाल, कायदेशीर मूल्यांकन किंवा विमा संरक्षणाची हमी नाही.',
    },
    history: {
      heading: 'जतन केलेले अहवाल (हा ब्राउझर)',
      backToApp: 'मुख्य स्क्रीनवर परत जा',
      empty: 'अद्याप कोणताही पुष्टी केलेला अहवाल जतन केलेला नाही.',
      sharedDeviceWarning:
        'सूचना: हे अहवाल फक्त तुमच्या सध्याच्या ब्राउझरमध्ये (localStorage) जतन केले आहेत आणि कोणत्याही विमा कंपनीकडे पाठवलेले नाहीत. सामायिक डिव्हाइस वापरत असल्यास काम पूर्ण झाल्यावर इतिहास साफ करा.',
      view: 'पहा',
      print: 'प्रिंट / PDF',
      json: 'JSON',
      delete: 'हटवा',
      confirmDelete: 'हा अहवाल कायमचा हटवायचा का?',
      clearAll: 'सर्व इतिहास साफ करा',
      confirmClearAll: 'सर्व जतन केलेले अहवाल हटवायचे का? ही कृती परत फिरवता येणार नाही.',
    },
  },
  'hi-IN': {
    tagline: 'बोलें. रिपोर्ट करें. समाधान पाएं.',
    savedReportsButton: 'सहेजी गई रिपोर्ट',
    welcomeTitle: 'हमें बताएं कि क्या हुआ। हम आपकी प्रारंभिक दुर्घटना रिपोर्ट तैयार करने में मदद करेंगे।',
    welcomeSubtitle:
      'मराठी, हिंदी या अंग्रेजी में बोलकर या टाइप करके अपने ऑटो-रिक्शा की दुर्घटना का विवरण दर्ज करें।',
    startReporting: 'रिपोर्टिंग शुरू करें',
    viewSavedReports: 'सहेजी गई रिपोर्ट देखें',
    privacyNotice:
      'रिकॉर्ड किया गया ऑडियो और बातचीत का टेक्स्ट Groq द्वारा प्रोसेस किया जाता है। सहायक का उत्तर Edge TTS सेवा को भेजा जाता है। हम कच्चा ऑडियो स्थायी रूप से सहेजते नहीं हैं। पुष्टि की गई रिपोर्ट केवल इस डिवाइस पर सहेजी जाती हैं। कृपया आधार नंबर, OTP या बैंक विवरण न दें।',
    appDisclaimer:
      'महत्वपूर्ण सूचना: रिक्शासाथी AI दुर्घटना विवरण दर्ज करने का सहायक है, कोई आधिकारिक बीमा दावा जमा करने का प्लेटफॉर्म नहीं है। रिपोर्ट बनने का अर्थ यह नहीं है कि बीमा कंपनी ने दावा प्राप्त या स्वीकृत किया है।',
    voiceOn: 'आवाज़ चालू',
    muted: 'म्यूट',
    newConversation: 'नई बातचीत',
    confirmDiscardNew: 'वर्तमान ड्राफ्ट की पुष्टि नहीं हुई है। क्या नई बातचीत शुरू करें?',
    startGuided: 'मार्गदर्शित बातचीत शुरू करें',
    tapToSpeak: 'बोलने के लिए दबाएं',
    micUnsupported: 'माइक उपलब्ध नहीं',
    stopAndSend: 'रोकें और भेजें',
    cancel: 'रद्द करें',
    playResponse: 'जवाब सुनें',
    stopSpeaking: 'बोलना रोकें',
    replayResponse: 'फिर से सुनें',
    editTranscriptLabel: 'पहचाना गया टेक्स्ट (भेजने से पहले सुधार सकते हैं)',
    sendMessage: 'संदेश भेजें',
    reRecord: 'फिर से रिकॉर्ड करें',
    states: {
      idle: 'बोलने के लिए माइक दबाएं या नीचे टाइप करें।',
      requesting_permission: 'माइक्रोफोन की अनुमति मांगी जा रही है...',
      recording: 'रिकॉर्डिंग चालू है... साफ़ बोलें और फिर रोकें दबाएं।',
      transcribing: 'आपकी आवाज़ को टेक्स्ट में बदला जा रहा है...',
      reviewing_transcript: 'नीचे दिए गए टेक्स्ट की जांच करें और भेजें।',
      thinking: 'आपका संदेश समझा जा रहा है...',
      generating_audio: 'बोलने वाला जवाब तैयार हो रहा है...',
      speaking: 'रिक्शासाथी बोल रहा है...',
      recoverable_error: 'आगे बढ़ने के लिए नीचे दिए गए विकल्प चुनें।',
    },
    progress: {
      title: 'रिपोर्ट प्रगति',
      essentialCompleted: 'जरूरी जानकारी पूरी',
      readyForReview: 'समीक्षा के लिए तैयार',
      safetyPause: 'सुरक्षा प्राथमिकता',
      collecting: 'जानकारी एकत्र की जा रही है',
      missingHelp: 'समीक्षा के लिए यह जरूरी जानकारी दें:',
      reviewReport: 'रिपोर्ट की समीक्षा और पुष्टि करें',
      emergencyHeading: 'आपातकालीन प्राथमिकता:',
      emergencyBody:
        'यदि किसी को गंभीर चोट लगी है या तत्काल खतरा है, तो कृपया पहले 112 पर कॉल करें।',
    },
    fields: {
      incidentDate: 'घटना की तारीख (या अनुमानित दिन)',
      incidentTime: 'अनुमानित समय',
      incidentLocation: 'घटना का स्थान',
      incidentDescription: 'दुर्घटना का विवरण',
      vehicleDamage: 'रिक्शा को नुकसान',
      injuryStatus: 'चोट की स्थिति',
      otherVehicleInvolved: 'क्या कोई अन्य वाहन शामिल था',
      additionalNotes: 'अतिरिक्त नोट्स',
    },
    triState: {
      yes: 'हाँ',
      no: 'नहीं',
      unknown: 'पता नहीं / अनिश्चित',
    },
    pendingValue: 'बाकी',
    review: {
      heading: 'दुर्घटना विवरण की समीक्षा और सुधार करें',
      subheading:
        'सुनिश्चित करें कि सभी विवरण सही हैं। आप किसी भी जानकारी को संपादित कर सकते हैं।',
      returnToConversation: 'बातचीत पर वापस जाएं',
      saveChanges: 'बदलाव सहेजें',
      savedSuccess: 'आपके बदलाव ड्राफ्ट में सहेजे गए हैं।',
      confirmationStatement:
        'मैंने इन सभी विवरणों की समीक्षा कर ली है और पुष्टि करता हूँ कि मेरी जानकारी के अनुसार ये सही हैं।',
      saveLocallyLabel:
        'इस पुष्टिकृत रिपोर्ट को इस ब्राउज़र में सहेजें (साझा डिवाइस पर आप इसे अनचेक रख सकते हैं)।',
      generateReport: 'रिपोर्ट तैयार करें',
      generating: 'रिपोर्ट बन रही है...',
      validationMissing: 'कृपया रिपोर्ट बनाने से पहले आवश्यक विवरण भरें।',
      safetyBlocked:
        'आपातकालीन सुरक्षा चेतावनी सक्रिय है। आगे बढ़ने से पहले सुरक्षा सुनिश्चित करें।',
    },
    success: {
      heading: 'आपकी दुर्घटना रिपोर्ट तैयार है।',
      referenceLabel: 'रिपोर्ट संदर्भ संख्या',
      createdLabel: 'बनाने का समय',
      revisedBadge: 'संशोधित रिपोर्ट',
      printPdf: 'Print / Save as PDF',
      pdfHint:
        'PDF सहेजने के लिए प्रिंट डायलॉग में "Save as PDF" चुनें और साफ़ प्रिंट के लिए "Headers and footers" बंद करें।',
      downloadJson: 'JSON डाउनलोड करें',
      viewFullReport: 'पूरी रिपोर्ट देखें',
      hideFullReport: 'रिपोर्ट छिपाएं',
      startNewIncident: 'नई घटना दर्ज करें',
      savedReports: 'सहेजी गई रिपोर्ट',
      nextStepsTitle: 'अगले कदम',
      nextStepsBody:
        'इस प्रारंभिक रिपोर्ट को अपने रिकॉर्ड के लिए PDF या JSON के रूप में सहेजें। आधिकारिक बीमा दावे के लिए अपनी बीमा कंपनी की आधिकारिक प्रक्रिया का पालन करें।',
    },
    reportDoc: {
      title: 'रिक्शासाथी AI — प्रारंभिक दुर्घटना रिपोर्ट',
      reference: 'संदर्भ संख्या',
      createdAt: 'निर्माण तिथि और समय',
      language: 'चयनित भाषा',
      revisedFrom: 'पिछली रिपोर्ट का संशोधित संस्करण',
      confirmationHeading: 'चालक की पुष्टि',
      confirmedStatus: 'पुष्टिकृत',
      disclaimer:
        'यह रिपोर्ट उपयोगकर्ता द्वारा दी गई और पुष्टि की गई जानकारी पर आधारित प्रारंभिक सारांश है। यह कोई आधिकारिक बीमा दावा, पुलिस रिपोर्ट, कानूनी मूल्यांकन या बीमा कवरेज की गारंटी नहीं है।',
    },
    history: {
      heading: 'सहेजी गई रिपोर्ट (यह ब्राउज़र)',
      backToApp: 'मुख्य स्क्रीन पर वापस जाएं',
      empty: 'अभी तक कोई पुष्टिकृत रिपोर्ट सहेजी नहीं गई है।',
      sharedDeviceWarning:
        'ध्यान दें: ये रिपोर्ट केवल आपके वर्तमान ब्राउज़र (localStorage) में सहेजी गई हैं और किसी बीमा कंपनी को नहीं भेजी गई हैं। साझा डिवाइस पर उपयोग के बाद इतिहास साफ़ करें।',
      view: 'देखें',
      print: 'प्रिंट / PDF',
      json: 'JSON',
      delete: 'हटाएं',
      confirmDelete: 'क्या आप इस रिपोर्ट को हटाना चाहते हैं?',
      clearAll: 'पूरा इतिहास साफ़ करें',
      confirmClearAll: 'क्या आप सभी सहेजी गई रिपोर्ट हटाना चाहते हैं? इसे वापस नहीं लाया जा सकता।',
    },
  },
  'en-IN': {
    tagline: 'Speak. Report. Resolve.',
    savedReportsButton: 'Saved Reports',
    welcomeTitle: 'Tell us what happened. We will help you prepare an incident report.',
    welcomeSubtitle:
      'Document your auto-rickshaw accident naturally by speaking or typing in Marathi, Hindi, or English.',
    startReporting: 'Start reporting',
    viewSavedReports: 'View saved reports',
    privacyNotice:
      'Recorded audio and conversation text may be processed by Groq. Assistant response text is sent to the Edge TTS service. Raw audio is not permanently stored by RickshaSathi AI. Confirmed reports may be stored locally on this device. Never enter Aadhaar numbers, OTPs, or banking credentials.',
    appDisclaimer:
      'Important Notice: RickshaSathi AI is an incident documentation assistant, not an official insurance claim submission platform. Generating a report does not mean an insurer has received, approved, or processed a claim.',
    voiceOn: 'Voice On',
    muted: 'Muted',
    newConversation: 'New Conversation',
    confirmDiscardNew:
      'Your current draft has not been finalized. Start a new conversation anyway?',
    startGuided: 'Start Guided Conversation',
    tapToSpeak: 'Tap to Speak',
    micUnsupported: 'Mic Unsupported',
    stopAndSend: 'Stop & Send',
    cancel: 'Cancel',
    playResponse: 'Play Response',
    stopSpeaking: 'Stop Speaking',
    replayResponse: 'Replay Response',
    editTranscriptLabel: 'Recognized Speech (Edit if needed before sending)',
    sendMessage: 'Send Message',
    reRecord: 'Re-record',
    states: {
      idle: 'Tap the microphone to speak, or type your message below.',
      requesting_permission: 'Requesting microphone access...',
      recording: 'Recording... Speak clearly, then tap Stop & Send.',
      transcribing: 'Transcribing your voice with Groq Whisper...',
      reviewing_transcript: 'Review or edit the recognized text below, then tap Send.',
      thinking: 'Understanding your message...',
      generating_audio: 'Preparing spoken response...',
      speaking: 'RickshaSathi is speaking...',
      recoverable_error: 'Action needed to continue.',
    },
    progress: {
      title: 'Incident Progress',
      essentialCompleted: 'essential details completed',
      readyForReview: 'Ready for review',
      safetyPause: 'Safety pause',
      collecting: 'Collecting details',
      missingHelp: 'To unlock report review, please provide:',
      reviewReport: 'Review & Confirm Report',
      emergencyHeading: 'Emergency Priority:',
      emergencyBody:
        'If anyone is seriously injured or in danger, please call 112 immediately before continuing.',
    },
    fields: {
      incidentDate: 'Incident Date (or approximate date)',
      incidentTime: 'Approximate Time',
      incidentLocation: 'Incident Location',
      incidentDescription: 'Incident Description',
      vehicleDamage: 'Vehicle Damage',
      injuryStatus: 'Injury Status',
      otherVehicleInvolved: 'Other Vehicle Involved',
      additionalNotes: 'Additional Notes',
    },
    triState: {
      yes: 'Yes',
      no: 'No',
      unknown: 'Unknown / Not sure',
    },
    pendingValue: 'Pending',
    review: {
      heading: 'Review & Edit Incident Details',
      subheading:
        'Check every detail below and edit anything that needs correction before confirming.',
      returnToConversation: 'Return to Conversation',
      saveChanges: 'Save Changes',
      savedSuccess: 'Your edits have been saved to the draft.',
      confirmationStatement:
        'I have reviewed these details and confirm that they are accurate to the best of my knowledge.',
      saveLocallyLabel:
        'Save this confirmed report in this browser (uncheck on shared devices).',
      generateReport: 'Generate Report',
      generating: 'Generating report...',
      validationMissing:
        'Please complete the essential incident details before generating a report.',
      safetyBlocked:
        'Emergency safety guidance is active. Ensure everyone is safe before finalizing.',
    },
    success: {
      heading: 'Your incident report is ready.',
      referenceLabel: 'Report Reference',
      createdLabel: 'Created At',
      revisedBadge: 'Revised Report',
      printPdf: 'Print / Save as PDF',
      pdfHint:
        'Use your browser print dialog, choose "Save as PDF", and uncheck "Headers and footers" for a clean printout.',
      downloadJson: 'Download JSON',
      viewFullReport: 'View Full Report',
      hideFullReport: 'Hide Full Report',
      startNewIncident: 'Start New Incident',
      savedReports: 'Saved Reports',
      nextStepsTitle: 'Next Steps',
      nextStepsBody:
        'Save a PDF or JSON copy for your records. Use your insurer’s official process to submit a formal claim.',
    },
    reportDoc: {
      title: 'RICKSHASATHI AI — PRELIMINARY INCIDENT REPORT',
      reference: 'Reference Number',
      createdAt: 'Created Date & Time',
      language: 'Report Language',
      revisedFrom: 'Revised from Reference',
      confirmationHeading: 'Driver Confirmation',
      confirmedStatus: 'Confirmed by driver',
      disclaimer:
        'This report is a preliminary summary based on information provided and confirmed by the user. It is not an official insurance claim, police report, legal assessment or guarantee of insurance coverage.',
    },
    history: {
      heading: 'Saved Reports (This Browser)',
      backToApp: 'Back to Assistant',
      empty: 'No confirmed reports have been saved on this browser yet.',
      sharedDeviceWarning:
        'Privacy Notice: Reports are stored only in this browser’s localStorage and are not synced to any insurer or cloud account. Clear history after use on shared devices.',
      view: 'View',
      print: 'Print / PDF',
      json: 'JSON',
      delete: 'Delete',
      confirmDelete: 'Delete this saved report?',
      clearAll: 'Clear History',
      confirmClearAll: 'Delete all saved reports from this browser? This cannot be undone.',
    },
  },
};
