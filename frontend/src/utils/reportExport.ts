import type { FinalizedIncidentReport } from '../types/report';

/**
 * Exports a finalized incident report as a formatted UTF-8 JSON file.
 * Contains only confirmed report fields and metadata (never API keys or raw audio).
 */
export function downloadReportJson(report: FinalizedIncidentReport): void {
  const jsonContent = JSON.stringify(report, null, 2);
  const blob = new Blob([jsonContent], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);

  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = `RickshaSathi-${report.referenceNumber}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    URL.revokeObjectURL(url);
  }
}
