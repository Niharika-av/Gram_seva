import { Bell, CheckCircle2, Clock, FilePlus2, FileText, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { fetchComplaints, fetchNotifications } from '../../services/complaintsService';
import type { Complaint, NotificationItem } from '../../types/database';

export function CitizenDashboardPage() {
  const { user, profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [cRes, nRes] = await Promise.all([
        fetchComplaints({ page: 1, pageSize: 50 }),
        fetchNotifications(user.id),
      ]);
      setComplaints(cRes.items);
      setNotifications(nRes.slice(0, 5));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const total = complaints.length;
  const submitted = complaints.filter((c) => c.status === 'Submitted').length;
  const active = complaints.filter(
    (c) => c.status === 'Under Review' || c.status === 'In Progress'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {profile?.full_name || 'Citizen'}
          </h1>
          <p className="text-sm text-slate-600">
            Track your village complaints and stay updated with Panchayat actions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/track"
            className="rounded-xl border border-[#14532D] px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-emerald-50"
          >
            Track by ID
          </Link>
          <Link
            to="/submit-complaint"
            className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#15803D]"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>Submit Complaint</span>
          </Link>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={loadData} />}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Complaints', value: total, icon: FileText, color: 'text-[#14532D] bg-emerald-50' },
          { label: 'Submitted', value: submitted, icon: Clock, color: 'text-sky-700 bg-sky-50' },
          { label: 'In Progress', value: active, icon: Clock, color: 'text-amber-700 bg-amber-50' },
          { label: 'Resolved', value: resolved, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{stat.value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {loading ? (
        <LoadingState message="Loading your complaints and notifications..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent Complaints */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Recent Complaints</h2>
              <Link
                to="/my-complaints"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#16A34A] hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {complaints.length === 0 ? (
              <EmptyState
                title="No complaints submitted yet"
                description="Report your first village issue to get a tracking reference ID."
                action={
                  <Link
                    to="/submit-complaint"
                    className="rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Submit Complaint
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {complaints.slice(0, 5).map((c) => (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-[#16A34A]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#14532D]">
                        {c.reference_id}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="mt-2 font-semibold text-slate-900">{c.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {c.category} • {c.village} • {new Date(c.created_at).toLocaleDateString()}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Recent Notifications</h2>
              <Link to="/notifications" className="text-sm font-semibold text-[#16A34A] hover:underline">
                View all
              </Link>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">No notifications yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {notifications.map((n) => (
                    <li key={n.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {new Date(n.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
