import { useLanguage } from '../../contexts/LanguageContext';
import type { ComplaintPriority, ComplaintStatus } from '../../types/database';

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  Submitted: 'bg-sky-50 text-sky-800 border-sky-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
};

const PRIORITY_STYLES: Record<ComplaintPriority, string> = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-blue-50 text-blue-700 border-blue-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Urgent: 'bg-red-50 text-red-700 border-red-200',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status]}`}
    >
      {t.statuses[status] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}
    >
      {priority}
    </span>
  );
}
