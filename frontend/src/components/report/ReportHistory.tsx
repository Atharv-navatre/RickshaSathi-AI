import {
  ArrowLeft,
  Download,
  Eye,
  Lock,
  Printer,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { UI_STRINGS } from '../../config/i18n';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import type { FinalizedIncidentReport } from '../../types/report';
import type { SupportedLanguageCode } from '../../types/voice';
import { downloadReportJson } from '../../utils/reportExport';
import { PrintableIncidentReport } from './PrintableIncidentReport';

interface ReportHistoryProps {
  language: SupportedLanguageCode;
  reports: readonly FinalizedIncidentReport[];
  storageError: string | null;
  onBack: () => void;
  onDeleteReport: (reportId: string) => void;
  onClearAll: () => void;
}

export function ReportHistory({
  language,
  reports,
  storageError,
  onBack,
  onDeleteReport,
  onClearAll,
}: ReportHistoryProps) {
  const strings = UI_STRINGS[language];
  const [selectedReport, setSelectedReport] =
    useState<FinalizedIncidentReport | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handlePrintReport = (report: FinalizedIncidentReport) => {
    setSelectedReport(report);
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#17382E] sm:text-2xl">
            {strings.history.heading}
          </h2>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] px-4 py-2 text-sm font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{strings.history.backToApp}</span>
          </button>
        </div>

        <div className="rounded-xl border border-[#D5DFD9] bg-[#F5F7F6] p-3.5 text-xs leading-relaxed text-stone-700">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#124C3D]" aria-hidden="true" />
            <p>{strings.history.sharedDeviceWarning}</p>
          </div>
        </div>

        {storageError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950"
          >
            {storageError}
          </div>
        )}

        {reports.length === 0 ? (
          <div className="rounded-xl border border-[#E8EEEB] bg-[#F5F7F6] px-4 py-8 text-center text-sm text-stone-600">
            {strings.history.empty}
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {reports.map((report) => {
                const langLabel = LANGUAGE_CONFIGS[report.language].nativeLabel;
                const dateText = new Date(report.createdAt).toLocaleString(
                  'en-IN',
                  { dateStyle: 'medium', timeStyle: 'short' },
                );
                const isConfirmingDelete = pendingDeleteId === report.reportId;

                return (
                  <li
                    key={report.reportId}
                    className="space-y-3 rounded-xl border border-[#D5DFD9] bg-[#F5F7F6]/60 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm font-bold text-[#124C3D]">
                          {report.referenceNumber}
                        </p>
                        <p className="text-xs text-stone-600">
                          {dateText} · {langLabel}
                        </p>
                        <p className="mt-1 text-sm text-stone-800">
                          {report.incidentDetails.incidentLocation ?? '—'} —{' '}
                          {report.incidentDetails.incidentDescription ?? '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedReport((prev) =>
                            prev?.reportId === report.reportId ? null : report,
                          )
                        }
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#D5DFD9] bg-white px-3 py-1.5 text-xs font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{strings.history.view}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintReport(report)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#D5DFD9] bg-white px-3 py-1.5 text-xs font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
                      >
                        <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{strings.history.print}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadReportJson(report)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#D5DFD9] bg-white px-3 py-1.5 text-xs font-semibold text-[#17382E] hover:bg-[#E8EEEB]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{strings.history.json}</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-red-800">
                            {strings.history.confirmDelete}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedReport?.reportId === report.reportId) {
                                setSelectedReport(null);
                              }
                              setPendingDeleteId(null);
                              onDeleteReport(report.reportId);
                            }}
                            className="min-h-9 rounded-lg bg-red-700 px-3 py-1 text-xs font-semibold text-white hover:bg-red-800"
                          >
                            {strings.triState.yes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="min-h-9 rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700"
                          >
                            {strings.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(report.reportId)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{strings.history.delete}</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-[#E8EEEB] pt-4">
              {confirmClearAll ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs">
                  <span className="font-semibold text-red-900">
                    {strings.history.confirmClearAll}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedReport(null);
                      setConfirmClearAll(false);
                      onClearAll();
                    }}
                    className="min-h-9 rounded-lg bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-800"
                  >
                    {strings.triState.yes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-9 rounded-lg border border-stone-300 bg-white px-3 py-1 font-medium text-stone-700"
                  >
                    {strings.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{strings.history.clearAll}</span>
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {selectedReport && <PrintableIncidentReport report={selectedReport} />}
    </div>
  );
}
