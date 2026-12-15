import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FolderOpen,
  PlusCircle,
  Printer,
} from 'lucide-react';
import { useState } from 'react';
import { UI_STRINGS } from '../../config/i18n';
import type { FinalizedIncidentReport } from '../../types/report';
import { downloadReportJson } from '../../utils/reportExport';
import { PrintableIncidentReport } from './PrintableIncidentReport';

interface ReportSuccessProps {
  report: FinalizedIncidentReport;
  storageWarning: string | null;
  onStartNewIncident: () => void;
  onOpenSavedReports: () => void;
}

export function ReportSuccess({
  report,
  storageWarning,
  onStartNewIncident,
  onOpenSavedReports,
}: ReportSuccessProps) {
  const strings = UI_STRINGS[report.language];
  const [showFullReport, setShowFullReport] = useState(true);

  const formattedCreatedAt = new Date(report.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handlePrint = () => {
    setShowFullReport(true);
    window.setTimeout(() => {
      window.print();
    }, 50);
  };

  return (
    <div className="space-y-6">
      <section
        data-print-hidden="true"
        className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-[#D5DFD9] bg-white p-6 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#124C3D]/10 text-[#124C3D]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#17382E] sm:text-2xl">
                {strings.success.heading}
              </h2>
              {report.isRevised && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                  {strings.success.revisedBadge}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-stone-600">
              {strings.success.referenceLabel}:{' '}
              <strong className="font-mono text-[#124C3D]">
                {report.referenceNumber}
              </strong>{' '}
              · {strings.success.createdLabel}: {formattedCreatedAt}
            </p>
          </div>
        </div>

        {storageWarning && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
          >
            {storageWarning}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#124C3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E3C30]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{strings.success.printPdf}</span>
          </button>

          <button
            type="button"
            onClick={() => downloadReportJson(report)}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#124C3D] bg-white px-5 py-2.5 text-sm font-semibold text-[#124C3D] hover:bg-[#F5F7F6]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{strings.success.downloadJson}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFullReport((prev) => !prev)}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-4 py-2.5 text-sm font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
          >
            {showFullReport ? (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>{strings.success.hideFullReport}</span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>{strings.success.viewFullReport}</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs text-stone-600">{strings.success.pdfHint}</p>

        <div className="rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-4 text-xs leading-relaxed text-stone-700">
          <strong className="text-[#17382E]">
            {strings.success.nextStepsTitle}:
          </strong>{' '}
          {strings.success.nextStepsBody}
        </div>

        <div className="flex flex-wrap gap-3 border-t border-[#E8EEEB] pt-4">
          <button
            type="button"
            onClick={onStartNewIncident}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2 text-sm font-semibold text-[#17382E] hover:bg-[#F5F7F6]"
          >
            <PlusCircle className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
            <span>{strings.success.startNewIncident}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSavedReports}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-white px-4 py-2 text-sm font-semibold text-[#17382E] hover:bg-[#F5F7F6]"
          >
            <FolderOpen className="h-4 w-4 text-[#124C3D]" aria-hidden="true" />
            <span>{strings.success.savedReports}</span>
          </button>
        </div>
      </section>

      {showFullReport && <PrintableIncidentReport report={report} />}
    </div>
  );
}
