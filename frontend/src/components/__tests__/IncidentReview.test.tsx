import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { IncidentReview } from '../report/IncidentReview';
import type { IncidentDraft } from '../../types/conversation';

const sampleDraft: IncidentDraft = {
  incidentDate: 'काल',
  incidentTime: 'संध्याकाळी ६ वाजता',
  incidentLocation: 'सोलापूर',
  incidentDescription: 'गाडीने मागून धडक दिली.',
  vehicleDamage: 'मागचा भाग खराब',
  injuryStatus: 'no',
  otherVehicleInvolved: 'yes',
  additionalNotes: null,
};

describe('IncidentReview', () => {
  it('requires explicit confirmation, invalidates confirmation on edit, and finalizes', async () => {
    const onSaveEdits = vi.fn().mockResolvedValue({ ok: true });
    const onFinalize = vi.fn().mockResolvedValue({ error: null });

    render(
      <IncidentReview
        language="mr-IN"
        draft={sampleDraft}
        conversationStatus="ready_for_review"
        safetyStatus="normal"
        onReturnToConversation={vi.fn()}
        onSaveEdits={onSaveEdits}
        onFinalize={onFinalize}
      />,
    );

    const generateBtn = screen.getByRole('button', {
      name: /अहवाल तयार करा/i,
    });
    expect(generateBtn).toBeDisabled();

    const checkbox = screen.getByRole('checkbox', {
      name: /पुष्टी करतो/i,
    });
    fireEvent.click(checkbox);
    expect(generateBtn).toBeEnabled();

    // Editing a field invalidates prior confirmation
    const dateInput = screen.getByLabelText(/अपघाताची तारीख/i);
    fireEvent.change(dateInput, { target: { value: 'परवा' } });
    expect(checkbox).not.toBeChecked();
    expect(generateBtn).toBeDisabled();

    fireEvent.click(checkbox);
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(onSaveEdits).toHaveBeenCalledWith(
        expect.objectContaining({ incidentDate: 'परवा' }),
      );
      expect(onFinalize).toHaveBeenCalledTimes(1);
    });
  });

  it('blocks finalization when safetyStatus is immediate_danger', () => {
    render(
      <IncidentReview
        language="en-IN"
        draft={sampleDraft}
        conversationStatus="safety_pause"
        safetyStatus="immediate_danger"
        onReturnToConversation={vi.fn()}
        onSaveEdits={vi.fn()}
        onFinalize={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole('checkbox', { name: /accurate to the best/i }),
    );
    expect(
      screen.getByRole('button', { name: /Generate Report/i }),
    ).toBeDisabled();
  });
});
