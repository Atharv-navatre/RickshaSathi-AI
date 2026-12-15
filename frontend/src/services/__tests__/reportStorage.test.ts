import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSavedReports,
  deleteSavedReport,
  loadSavedReports,
  REPORT_STORAGE_KEY,
  saveConfirmedReport,
} from '../reportStorage';
import type { FinalizedIncidentReport } from '../../types/report';

function makeReport(
  id: string,
  ref: string,
  createdAt = '2026-12-15T12:00:00.000Z',
): FinalizedIncidentReport {
  return {
    schemaVersion: '1.0.0',
    reportId: id,
    referenceNumber: ref,
    createdAt,
    language: 'mr-IN',
    draftRevision: 2,
    isRevised: false,
    previousReferenceNumber: null,
    incidentDetails: {
      incidentDate: 'परवा',
      incidentTime: 'संध्याकाळी ६ वाजता',
      incidentLocation: 'सात रस्ता, सोलापूर',
      incidentDescription: 'मागून धडक दिली.',
      vehicleDamage: 'मागचा भाग खराब',
      injuryStatus: 'no',
      otherVehicleInvolved: 'yes',
      additionalNotes: null,
    },
    confirmation: {
      confirmed: true,
      confirmedAt: createdAt,
      statement: 'मी पुष्टी करतो.',
    },
    disclaimer: 'हा प्राथमिक सारांश आहे.',
  };
}

describe('reportStorage', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('saves newest first, prevents duplicates, deletes, and clears', () => {
    const r1 = makeReport('id-1', 'RSA-20261215-AAAAAAAA', '2026-12-15T10:00:00.000Z');
    const r2 = makeReport('id-2', 'RSA-20261215-BBBBBBBB', '2026-12-15T11:00:00.000Z');

    saveConfirmedReport(r1);
    saveConfirmedReport(r2);
    saveConfirmedReport(r1); // duplicate prevented

    const loaded = loadSavedReports();
    expect(loaded.reports).toHaveLength(2);
    expect(loaded.reports[0]?.referenceNumber).toBe('RSA-20261215-BBBBBBBB');

    const afterDel = deleteSavedReport('id-2');
    expect(afterDel.reports).toHaveLength(1);

    const afterClear = clearSavedReports();
    expect(afterClear.reports).toHaveLength(0);
  });

  it('recovers gracefully from corrupted localStorage', () => {
    window.localStorage.setItem(REPORT_STORAGE_KEY, '{not valid json');
    const res = loadSavedReports();
    expect(res.reports).toEqual([]);
    expect(res.error).toBeTruthy();

    window.localStorage.setItem(
      REPORT_STORAGE_KEY,
      JSON.stringify([{ bad: true }, makeReport('id-1', 'RSA-20261215-CCCCCCCC')]),
    );
    const partial = loadSavedReports();
    expect(partial.reports).toHaveLength(1);
    expect(partial.error).toContain('corrupted');
  });

  it('handles localStorage quota exceeded without crashing', () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

    const res = saveConfirmedReport(
      makeReport('id-q', 'RSA-20261215-DDDDDDDD'),
    );
    expect(res.error).toContain('Unable to save report');
    setItemSpy.mockRestore();
  });
});
