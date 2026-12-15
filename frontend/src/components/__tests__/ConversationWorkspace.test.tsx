import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConversationWorkspace } from '../voice/ConversationWorkspace';

describe('ConversationWorkspace', () => {
  it('renders the accident assistance companion UI and language selector', () => {
    render(<ConversationWorkspace />);

    expect(
      screen.getByText(/तुमचा अपघात सहाय्यक · Your Accident Assistance Companion/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /मराठी/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByText(/Recorded audio and conversation text are processed by Groq/i),
    ).toBeInTheDocument();
  });

  it('allows switching languages in the UI', () => {
    render(<ConversationWorkspace />);

    const hindiBtn = screen.getByRole('button', { name: /हिंदी/i });
    fireEvent.click(hindiBtn);
    expect(hindiBtn).toHaveAttribute('aria-pressed', 'true');
  });
});
