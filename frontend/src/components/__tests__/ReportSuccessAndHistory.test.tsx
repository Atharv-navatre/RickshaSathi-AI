import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReportHistory } from '../report/ReportHistory';
import { ReportSuccess } from '../report/ReportSuccess';
import type { FinalizedIncidentReport } from '../../types/report';

const sampleReport: FinalizedIncidentReport = {
  schemaVersion: '1.0.0',
  reportId: 'uuid-1',
  referenceNumber: 'RSA-20261215-ABCDEF12',
  createdAt: '2026-12-15T12:00:00.000Z',
  language: 'mr-IN',
  draftRevision: 2,
  isRevised: false,
  previousReferenceNumber: null,
  incidentDetails: {
    incidentDate: 'परवा',
    incidentTime: 'संध्याकाळी ६ वाजता',
    incidentLocation: 'सात रस्ता, सोलापूर',
    incidentDescription: 'मागून धडक दिली.',
    vehicleDamage: 'मागचा भाग आणि टेललाईट खराब',
    injuryStatus: 'no',
    otherVehicleInvolved: 'yes',
    additionalNotes: null,
  },
  confirmation: {
    confirmed: true,
    confirmedAt: '2026-12-15T12:00:00.000Z',
    statement: 'मी पुष्टी करतो.',
  },
  disclaimer: 'हा प्राथमिक सारांश आहे.',
};

describe('ReportSuccess and ReportHistory', () => {
  it('renders finalized report, reference number, and printable report', () => {
    render(
      <ReportSuccess
        report={sampleReport}
        storageWarning={null}
        onStartNewIncident={vi.fn()}
        onOpenSavedReports={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/तुमचा अपघात अहवाल तयार आहे/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText('RSA-20261215-ABCDEF12').length).toBeGreaterThan(
      0,
    );
    expect(
      screen.getByText(/रिक्षासाथी AI — प्राथमिक अपघात अहवाल/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/चालकाने तपशीलांची पुष्टी केली आहे\./i),
    ).toBeInTheDocument();
  });

  it('requires confirmation before deleting a saved report in ReportHistory', () => {
    const onDelete = vi.fn();
    render(
      <ReportHistory
        language="en-IN"
        reports={[sampleReport]}
        storageError={null}
        onBack={vi.fn()}
        onDeleteReport={onDelete}
        onClearAll={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^Delete$/i }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /^Yes$/i }));
    expect(onDelete).toHaveBeenCalledWith('uuid-1');
  });
});
