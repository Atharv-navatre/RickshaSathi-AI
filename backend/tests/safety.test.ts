import { describe, expect, it } from 'vitest';
import { evaluateSafety } from '../src/services/safetyService.js';

describe('evaluateSafety', () => {
  it('triggers immediate_danger and 112 guidance for severe bleeding in Marathi', () => {
    const result = evaluateSafety(
      'माझ्या पायाला खूप दुखापत झाली आहे आणि रक्त येत आहे.',
      'mr-IN',
      'normal',
    );

    expect(result.safetyStatus).toBe('immediate_danger');
    expect(result.conversationStatusOverride).toBe('safety_pause');
    expect(result.emergencyMessageOverride).toContain('112');
    expect(result.injuryStatusOverride).toBe('yes');
  });

  it('does not misclassify negated Marathi/Hindi/English injury statements', () => {
    const mrNegated = evaluateSafety(
      'कोणालाही दुखापत झाली नाही.',
      'mr-IN',
      'normal',
    );
    expect(mrNegated.safetyStatus).toBe('normal');
    expect(mrNegated.conversationStatusOverride).toBeNull();

    const hiNegated = evaluateSafety(
      'किसी को चोट नहीं लगी है।',
      'hi-IN',
      'possible_injury',
    );
    expect(hiNegated.safetyStatus).toBe('normal');
    expect(hiNegated.injuryStatusOverride).toBe('no');

    const enNegated = evaluateSafety(
      'No one was injured in the accident.',
      'en-IN',
      'normal',
    );
    expect(enNegated.safetyStatus).toBe('normal');
  });
});
