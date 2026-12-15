import { LANGUAGE_CONFIGS } from '../config/languages';
import type { SpeechErrorCode, SpeechErrorInfo } from '../types/speech';
import type { SupportedLanguageCode } from '../types/voice';

/**
 * Maps Web Speech API error codes to structured application error codes.
 */
export function mapBrowserSpeechErrorCode(rawError: string): SpeechErrorCode {
  switch (rawError) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'permission-denied';
    case 'audio-capture':
      return 'no-microphone';
    case 'no-speech':
      return 'no-speech';
    case 'network':
      return 'network';
    case 'language-not-supported':
      return 'unsupported-language';
    case 'aborted':
      return 'aborted';
    default:
      return 'unexpected';
  }
}

export function getLocalizedSpeechError(
  code: SpeechErrorCode,
  language: SupportedLanguageCode,
): SpeechErrorInfo {
  return {
    code,
    message: LANGUAGE_CONFIGS[language].errors[code],
  };
}
