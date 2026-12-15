import type { FinalizedIncidentReport } from '../types/report';

export const REPORT_STORAGE_KEY = 'rickshasathi.confirmedReports.v1';
export const MAX_SAVED_REPORTS = 20;

export interface ReportStorageResult {
  reports: FinalizedIncidentReport[];
  error: string | null;
}

function isValidReport(item: unknown): item is FinalizedIncidentReport {
  if (typeof item !== 'object' || item === null) {
    return false;
  }
  const r = item as Partial<FinalizedIncidentReport>;
  return (
    typeof r.schemaVersion === 'string' &&
    typeof r.reportId === 'string' &&
    typeof r.referenceNumber === 'string' &&
    typeof r.createdAt === 'string' &&
    (r.language === 'mr-IN' || r.language === 'hi-IN' || r.language === 'en-IN') &&
    typeof r.incidentDetails === 'object' &&
    r.incidentDetails !== null &&
    typeof r.confirmation === 'object' &&
    r.confirmation !== null &&
    r.confirmation.confirmed === true &&
    typeof r.disclaimer === 'string'
  );
}

export function loadSavedReports(): ReportStorageResult {
  try {
    const raw = window.localStorage.getItem(REPORT_STORAGE_KEY);
    if (!raw) {
      return { reports: [], error: null };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return {
        reports: [],
        error: 'Saved report storage was corrupted and has been reset.',
      };
    }

    const valid = parsed.filter(isValidReport);
    valid.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return {
      reports: valid.slice(0, MAX_SAVED_REPORTS),
      error:
        valid.length < parsed.length
          ? 'Some corrupted entries were skipped.'
          : null,
    };
  } catch {
    return {
      reports: [],
      error: 'Local report storage is unavailable or corrupted.',
    };
  }
}

export function saveConfirmedReport(
  report: FinalizedIncidentReport,
): ReportStorageResult {
  const current = loadSavedReports();
  const deduped = current.reports.filter(
    (item) =>
      item.reportId !== report.reportId &&
      item.referenceNumber !== report.referenceNumber,
  );
  const next = [report, ...deduped].slice(0, MAX_SAVED_REPORTS);

  try {
    window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(next));
    return { reports: next, error: null };
  } catch {
    return {
      reports: current.reports,
      error:
        'Unable to save report to local browser storage (storage quota exceeded or blocked).',
    };
  }
}

export function deleteSavedReport(reportId: string): ReportStorageResult {
  const current = loadSavedReports();
  const next = current.reports.filter((item) => item.reportId !== reportId);

  try {
    window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(next));
    return { reports: next, error: null };
  } catch {
    return {
      reports: current.reports,
      error: 'Unable to update local report storage.',
    };
  }
}

export function clearSavedReports(): ReportStorageResult {
  try {
    window.localStorage.removeItem(REPORT_STORAGE_KEY);
    return { reports: [], error: null };
  } catch {
    return {
      reports: [],
      error: 'Unable to clear local report storage.',
    };
  }
}
