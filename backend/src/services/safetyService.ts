import type { ConversationStatus, SafetyStatus } from '../schemas/conversation.js';
import type { IncidentDraft, SupportedLanguage } from '../schemas/incident.js';

const NEGATED_INJURY_PATTERNS = [
  /कोणालाही\s*दुखापत\s*(?:झाली\s*)?नाही/i,
  /दुखापत\s*(?:झाली\s*)?नाही/i,
  /कोणीही\s*जखमी\s*नाही/i,
  /किसी\s*को\s*(?:भी\s*)?चोट\s*नहीं/i,
  /चोट\s*नहीं\s*(?:लगी|आई)/i,
  /कोई\s*घायल\s*नहीं/i,
  /\bno\s*(?:one|body)\s*(?:was|is|got)?\s*(?:injured|hurt)\b/i,
  /\bno\s*injur(?:y|ies)\b/i,
  /\bnot\s*(?:injured|hurt)\b/i,
];

const IMMEDIATE_DANGER_PATTERNS = [
  /रक्त\s*(?:येत|वाहत|निघत)/i,
  /खून\s*(?:बह|निकल|आ)\s*रहा/i,
  /बेशुद्ध|बेहोश/i,
  /श्वास\s*(?:घेता\s*येत\s*नाही|बंद|अटक)/i,
  /सांस\s*(?:नहीं\s*आ|रुक)/i,
  /अडकलो|फंस\s*गया|आग\s*लागली|आग\s*लग\s*गई/i,
  /\b(?:heavy\s*bleeding|bleeding\s*badly|unconscious|not\s*breathing|chest\s*pain|trapped|fire|severe\s*injury)\b/i,
];

const POSSIBLE_INJURY_PATTERNS = [
  /दुखापत\s*झाली|जखमी|लागले\s*आहे|पायाला.*दुख/i,
  /चोट\s*(?:लगी|आई)|घायल|दर्द\s*हो\s*रहा/i,
  /\b(?:injured|hurt|bleeding|fracture|ambulance|hospital)\b/i,
];

const EMERGENCY_MESSAGES: Record<SupportedLanguage, string> = {
  'mr-IN':
    'तुम्ही सुरक्षित राहा. गंभीर दुखापत किंवा धोका असल्यास कृपया ताबडतोब 112 वर कॉल करून आपत्कालीन मदत घ्या. तुम्ही सुरक्षित असाल तेव्हाच पुढे माहिती द्या.',
  'hi-IN':
    'कृपया पहले अपनी सुरक्षा का ध्यान रखें। गंभीर चोट या खतरे की स्थिति में तुरंत 112 पर कॉल करके आपातकालीन मदद लें। सुरक्षित होने पर ही आगे जानकारी दें।',
  'en-IN':
    'Please prioritize your safety first. If anyone is seriously injured or in immediate danger, call 112 for emergency help right away. Continue documenting only when it is safe.',
};

export interface SafetyEvaluation {
  safetyStatus: SafetyStatus;
  conversationStatusOverride: ConversationStatus | null;
  emergencyMessageOverride: string | null;
  injuryStatusOverride: IncidentDraft['injuryStatus'] | null;
}

/**
 * Evaluates user text and model output for immediate danger or injury,
 * carefully excluding negated injury statements.
 */
export function evaluateSafety(
  userMessage: string,
  language: SupportedLanguage,
  modelSafetyStatus: SafetyStatus,
): SafetyEvaluation {
  const isNegated = NEGATED_INJURY_PATTERNS.some((pattern) =>
    pattern.test(userMessage),
  );

  if (IMMEDIATE_DANGER_PATTERNS.some((pattern) => pattern.test(userMessage))) {
    return {
      safetyStatus: 'immediate_danger',
      conversationStatusOverride: 'safety_pause',
      emergencyMessageOverride: EMERGENCY_MESSAGES[language],
      injuryStatusOverride: 'yes',
    };
  }

  if (modelSafetyStatus === 'immediate_danger') {
    return {
      safetyStatus: 'immediate_danger',
      conversationStatusOverride: 'safety_pause',
      emergencyMessageOverride: EMERGENCY_MESSAGES[language],
      injuryStatusOverride: null,
    };
  }

  if (
    !isNegated &&
    POSSIBLE_INJURY_PATTERNS.some((pattern) => pattern.test(userMessage))
  ) {
    return {
      safetyStatus: 'possible_injury',
      conversationStatusOverride: null,
      emergencyMessageOverride: null,
      injuryStatusOverride: 'yes',
    };
  }

  if (isNegated && modelSafetyStatus !== 'normal') {
    return {
      safetyStatus: 'normal',
      conversationStatusOverride: null,
      emergencyMessageOverride: null,
      injuryStatusOverride: 'no',
    };
  }

  return {
    safetyStatus: modelSafetyStatus,
    conversationStatusOverride: null,
    emergencyMessageOverride: null,
    injuryStatusOverride: null,
  };
}
