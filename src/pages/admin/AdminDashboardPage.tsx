import { CheckCircle2, Clock, FileText, FolderSearch, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { fetchComplaints } from '../../services/complaintsService';
import { COMPLAINT_CATEGORIES, type Complaint } from '../../types/database';

export function AdminDashboardPage() {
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
      setError(err instanceof Error ? err.message : 'Failed to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = {
    total: complaints.length,
    submitted: complaints.filter((c) => c.status === 'Submitted').length,
    underReview: complaints.filter((c) => c.status === 'Under Review').length,
    inProgress: complaints.filter((c) => c.status === 'In Progress').length,
    resolved: complaints.filter((c) => c.status === 'Resolved').length,
    rejected: complaints.filter((c) => c.status === 'Rejected').length,
  };

  const categoryCounts = COMPLAINT_CATEGORIES.map((cat) => ({
    category: cat,
    count: complaints.filter((c) => c.category === cat).length,
  }));
  const maxCategoryCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  // Monthly trend (last 6 months)
  const monthlyData = (() => {
    const map = new Map<string, number>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      map.set(key, 0);
    }
    for (const c of complaints) {
      const d = new Date(c.created_at);
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (map.has(key)) {
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).map(([month, count]) => ({ month, count }));
  })();
  const maxMonthlyCount = Math.max(1, ...monthlyData.map((m) => m.count));

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Panchayat Dashboard</h1>
            <p className="text-sm text-slate-600">
              Live overview of village complaints, categories, and resolution progress.
            </p>
          </div>
          <Link
            to="/admin/complaints"
            className="rounded-xl bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            Manage Complaints
          </Link>
        </div>

        {error && <ErrorAlert message={error} onRetry={load} />}

        {loading ? (
          <LoadingState message="Loading live analytics..." />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                { label: 'Total Complaints', value: counts.total, icon: FileText, cls: 'bg-emerald-50 text-[#14532D]' },
                { label: 'Submitted', value: counts.submitted, icon: Clock, cls: 'bg-sky-50 text-sky-700' },
                { label: 'Under Review', value: counts.underReview, icon: FolderSearch, cls: 'bg-amber-50 text-amber-700' },
                { label: 'In Progress', value: counts.inProgress, icon: Clock, cls: 'bg-indigo-50 text-indigo-700' },
                { label: 'Resolved', value: counts.resolved, icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-700' },
                { label: 'Rejected', value: counts.rejected, icon: XCircle, cls: 'bg-rose-50 text-rose-700' },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {kpi.label}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">{kpi.value}</p>
                    </div>
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.cls}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">Category-wise Breakdown</h2>
                <div className="mt-4 space-y-3">
                  {categoryCounts.map((item) => (
                    <div key={item.category}>
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span>{item.category}</span>
                        <span>{item.count}</span>
                      </div>
                      <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#16A34A]"
                          style={{ width: `${(item.count / maxCategoryCount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">6-Month Complaint Trend</h2>
                <div className="mt-6 flex h-48 items-end gap-3">
                  {monthlyData.map((m) => (
                    <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700">{m.count}</span>
                      <div className="flex h-36 w-full items-end rounded-lg bg-slate-100 p-1">
                        <div
                          className="w-full rounded-md bg-[#14532D] transition-all"
                          style={{ height: `${Math.max(6, (m.count / maxMonthlyCount) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">{m.month}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Complaints */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Recent Complaints</h2>
                <Link to="/admin/complaints" className="text-xs font-semibold text-[#16A34A] hover:underline">
                  View all
                </Link>
              </div>
              {complaints.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No complaints yet"
                    description="Complaints submitted by citizens will appear here."
                  />
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <th className="py-2.5 pr-4">Ref ID</th>
                        <th className="py-2.5 pr-4">Title</th>
                        <th className="py-2.5 pr-4">Village</th>
                        <th className="py-2.5 pr-4">Category</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {complaints.slice(0, 6).map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#14532D]">
                            {c.reference_id}
                          </td>
                          <td className="py-3 pr-4 font-medium text-slate-900">{c.title}</td>
                          <td className="py-3 pr-4 text-slate-600">{c.village}</td>
                          <td className="py-3 pr-4 text-slate-600">{c.category}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="py-3 text-xs text-slate-500">
                            {new Date(c.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
