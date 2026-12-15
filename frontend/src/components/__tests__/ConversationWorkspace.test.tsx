import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../../App';

describe('ConversationWorkspace (integrated in App)', () => {
  it('renders welcome screen, transitions to conversation workspace, and switches languages', () => {
    render(<App />);

    expect(
      screen.getByText(/काय झाले ते आम्हाला सांगा/i),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /अपघाताची नोंद सुरू करा/i }),
    );

    expect(
      screen.getByText(/नोंदवलेला आवाज आणि संभाषण मजकूर Groq द्वारे/i),
    ).toBeInTheDocument();

    const hindiBtns = screen.getAllByRole('button', { name: /हिंदी/i });
    fireEvent.click(hindiBtns[0]!);

    expect(
      screen.getByText(/रिकॉर्ड किया गया ऑडियो और बातचीत का टेक्स्ट Groq/i),
    ).toBeInTheDocument();
  });
});
