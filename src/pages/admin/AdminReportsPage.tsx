import { Download, FileSpreadsheet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { fetchComplaints } from '../../services/complaintsService';
import { COMPLAINT_CATEGORIES, type Complaint } from '../../types/database';
import { exportComplaintsToCSV, exportComplaintsToPDF } from '../../utils/exportReports';

export function AdminReportsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchComplaints({ page: 1, pageSize: 500 });
      setComplaints(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const now = Date.now();
  const dailyCount = complaints.filter(
    (c) => now - new Date(c.created_at).getTime() <= 24 * 60 * 60 * 1000
  ).length;
  const weeklyCount = complaints.filter(
    (c) => now - new Date(c.created_at).getTime() <= 7 * 24 * 60 * 60 * 1000
  ).length;
  const monthlyCount = complaints.filter(
    (c) => now - new Date(c.created_at).getTime() <= 30 * 24 * 60 * 60 * 1000
  ).length;

  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const pendingCount = complaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
            <p className="text-sm text-slate-600">
              Generate Panchayat performance summaries and export CSV or PDF reports.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={complaints.length === 0}
              onClick={() => exportComplaintsToCSV(complaints)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#14532D] bg-white px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-emerald-50 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={complaints.length === 0}
              onClick={() => exportComplaintsToPDF(complaints)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {error && <ErrorAlert message={error} onRetry={load} />}

        {loading ? (
          <LoadingState message="Calculating report metrics..." />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'Last 24 Hours', value: dailyCount },
                { label: 'Last 7 Days', value: weeklyCount },
                { label: 'Last 30 Days', value: monthlyCount },
                { label: 'Resolved', value: resolvedCount },
                { label: 'Pending', value: pendingCount },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[#14532D]">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Category-Wise Summary</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5">Category</th>
                      <th className="py-2.5">Total</th>
                      <th className="py-2.5">Resolved</th>
                      <th className="py-2.5">Pending</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {COMPLAINT_CATEGORIES.map((cat) => {
                      const catItems = complaints.filter((c) => c.category === cat);
                      const res = catItems.filter((c) => c.status === 'Resolved').length;
                      const pen = catItems.filter(
                        (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
                      ).length;
                      return (
                        <tr key={cat}>
                          <td className="py-3 font-medium text-slate-900">{cat}</td>
                          <td className="py-3">{catItems.length}</td>
                          <td className="py-3 text-emerald-700">{res}</td>
                          <td className="py-3 text-amber-700">{pen}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
