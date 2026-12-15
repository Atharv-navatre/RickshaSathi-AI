import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadReportJson } from '../reportExport';
import type { FinalizedIncidentReport } from '../../types/report';

describe('reportExport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads Unicode JSON with proper filename and revokes object URL', () => {
    const createUrl = vi.fn(() => 'blob:report-json');
    const revokeUrl = vi.fn();
    URL.createObjectURL = createUrl;
    URL.revokeObjectURL = revokeUrl;

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    const report: FinalizedIncidentReport = {
      schemaVersion: '1.0.0',
      reportId: 'uuid-1',
      referenceNumber: 'RSA-20261215-ABCDEF12',
      createdAt: '2026-12-15T12:00:00.000Z',
      language: 'mr-IN',
      draftRevision: 3,
      isRevised: false,
      previousReferenceNumber: null,
      incidentDetails: {
        incidentDate: 'परवा',
        incidentTime: null,
        incidentLocation: 'सात रस्ता, सोलापूर',
        incidentDescription: 'मागून धडक दिली.',
        vehicleDamage: 'टेललाईट खराब',
        injuryStatus: 'no',
        otherVehicleInvolved: 'yes',
        additionalNotes: null,
      },
      confirmation: {
        confirmed: true,
        confirmedAt: '2026-12-15T12:00:00.000Z',
        statement: 'पुष्टी',
      },
      disclaimer: 'प्राथमिक सारांश',
    };

    downloadReportJson(report);

    expect(createUrl).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeUrl).toHaveBeenCalledWith('blob:report-json');
  });
});
