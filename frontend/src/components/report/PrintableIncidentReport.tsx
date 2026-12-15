import { UI_STRINGS } from '../../config/i18n';
import { LANGUAGE_CONFIGS } from '../../config/languages';
import type { FinalizedIncidentReport } from '../../types/report';

interface PrintableIncidentReportProps {
  report: FinalizedIncidentReport;
}

export function PrintableIncidentReport({
  report,
}: PrintableIncidentReportProps) {
  const strings = UI_STRINGS[report.language];
  const langLabel = LANGUAGE_CONFIGS[report.language].nativeLabel;
  const details = report.incidentDetails;

  const formattedCreatedAt = new Date(report.createdAt).toLocaleString(
    report.language,
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    },
  );

  const rows: Array<{ label: string; value: string }> = [
    {
      label: strings.fields.incidentDate,
      value: details.incidentDate ?? strings.pendingValue,
    },
    {
      label: strings.fields.incidentTime,
      value: details.incidentTime ?? strings.triState.unknown,
    },
    {
      label: strings.fields.incidentLocation,
      value: details.incidentLocation ?? strings.pendingValue,
    },
    {
      label: strings.fields.incidentDescription,
      value: details.incidentDescription ?? strings.pendingValue,
    },
    {
      label: strings.fields.vehicleDamage,
      value: details.vehicleDamage ?? strings.pendingValue,
    },
    {
      label: strings.fields.injuryStatus,
      value: strings.triState[details.injuryStatus],
    },
    {
      label: strings.fields.otherVehicleInvolved,
      value: strings.triState[details.otherVehicleInvolved],
    },
    ...(details.additionalNotes
      ? [
          {
            label: strings.fields.additionalNotes,
            value: details.additionalNotes,
          },
        ]
      : []),
  ];

  return (
    <article
      data-print-report="true"
      lang={report.language}
      className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-[#D5DFD9] bg-white p-6 text-stone-900 sm:p-8"
    >
      <div className="print-avoid-break flex flex-wrap items-start justify-between gap-4 border-b border-stone-300 pb-4">
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt="RickshaSathi AI"
            className="h-10 w-10 rounded-xl"
          />
          <div>
            <p className="text-xs font-bold tracking-wider text-[#124C3D] uppercase">
              RickshaSathi AI · {strings.tagline}
            </p>
            <h2 className="text-lg font-bold text-stone-900">
              {strings.reportDoc.title}
            </h2>
          </div>
        </div>

        <div className="text-left text-xs text-stone-700 sm:text-right">
          <div>
            <strong>{strings.reportDoc.reference}:</strong>{' '}
            <span className="font-mono font-semibold">
              {report.referenceNumber}
            </span>
          </div>
          <div>
            <strong>{strings.reportDoc.createdAt}:</strong> {formattedCreatedAt}
          </div>
          <div>
            <strong>{strings.reportDoc.language}:</strong> {langLabel} (
            {report.language})
          </div>
          {report.isRevised && report.previousReferenceNumber && (
            <div className="mt-0.5 font-semibold text-amber-800">
              {strings.reportDoc.revisedFrom}: {report.previousReferenceNumber}
            </div>
          )}
        </div>
      </div>

      <dl className="divide-y divide-stone-200 rounded-xl border border-stone-200">
        {rows.map((row) => (
          <div
            key={row.label}
            className="print-avoid-break grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[220px_1fr] sm:gap-4"
          >
            <dt className="text-xs font-semibold text-stone-600">{row.label}</dt>
            <dd className="text-sm leading-relaxed break-words text-stone-900">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="print-avoid-break rounded-xl border border-stone-200 bg-stone-50 p-4 text-xs leading-relaxed text-stone-800">
        <p className="font-bold text-[#124C3D]">
          {strings.reportDoc.confirmedStatus}
        </p>
        <p className="mt-1">{report.confirmation.statement}</p>
      </div>

      <div className="print-avoid-break rounded-xl border border-stone-300 bg-stone-50 p-4 text-xs leading-relaxed text-stone-700">
        {report.disclaimer || strings.reportDoc.disclaimer}
      </div>
    </article>
  );
}
