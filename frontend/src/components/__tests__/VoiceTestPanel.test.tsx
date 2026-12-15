import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import { VoiceTestPanel } from '../voice/VoiceTestPanel';
import {
  clearMockSpeechApis,
  installMockSpeechApis,
} from '../../test/speechMocks';

describe('VoiceTestPanel', () => {
  afterEach(() => {
    clearMockSpeechApis();
  });

  it('defaults to Marathi and supports text fallback when speech recognition is unsupported', async () => {
    clearMockSpeechApis();
    render(<VoiceTestPanel />);

    const marathiBtn = screen.getByRole('button', { name: /मराठी/i });
    expect(marathiBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/STT API: Unsupported/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/Type Your Message/i);
    fireEvent.change(input, {
      target: { value: 'काल संध्याकाळी अपघात झाला.' },
    });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(input).toHaveValue('');
    });
    expect(
      screen.getByText('काल संध्याकाळी अपघात झाला.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(LANGUAGE_CONFIGS['mr-IN'].acknowledgment),
    ).toBeInTheDocument();
  });

  it('allows switching language and displays local voice-test greeting', () => {
    installMockSpeechApis();
    render(<VoiceTestPanel />);

    fireEvent.click(screen.getByRole('button', { name: /हिंदी/i }));
    fireEvent.click(screen.getByRole('button', { name: /Start Voice Test/i }));

    expect(
      screen.getByText(LANGUAGE_CONFIGS['hi-IN'].greeting),
    ).toBeInTheDocument();
    expect(screen.getByText(/Local voice-test response/i)).toBeInTheDocument();
  });
});
