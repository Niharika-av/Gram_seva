import { Eye, Loader2, Search, Upload, UserCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { getSignedStorageUrl } from '../../lib/supabase';
import {
  assignOfficialToComplaint,
  fetchComplaints,
  fetchComplaintUpdates,
  fetchProfilesByRole,
  updateComplaintStatusSecure,
  validateImageFiles,
} from '../../services/complaintsService';
import {
  ALLOWED_STATUS_TRANSITIONS,
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  type Complaint,
  type ComplaintCategory,
  type ComplaintStatus,
  type ComplaintUpdate,
  type Profile,
} from '../../types/database';

export function AdminComplaintsPage() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [officials, setOfficials] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<ComplaintCategory | 'All'>('All');
  const [villageFilter, setVillageFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected complaint detail drawer
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [assignOfficialId, setAssignOfficialId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('Under Review');
  const [remarks, setRemarks] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolutionFiles, setResolutionFiles] = useState<File[]>([]);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadList = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, oList] = await Promise.all([
        fetchComplaints({
          search,
          status: statusFilter,
          category: categoryFilter,
          village: villageFilter,
          page: 1,
          pageSize: 100,
        }),
        isAdmin ? fetchProfilesByRole('official') : Promise.resolve([]),
      ]);
      setComplaints(cRes.items);
      setOfficials(oList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList();
  }, [statusFilter, categoryFilter]);

  const openComplaint = async (c: Complaint) => {
    setSelected(c);
    setActionError(null);
    setAssignOfficialId(c.assigned_official_id ?? '');
    setAssignNotes('');
    const allowed = ALLOWED_STATUS_TRANSITIONS[c.status];
    setNextStatus(allowed[0] ?? c.status);
    setRemarks('');
    setResolutionNotes(c.resolution_notes ?? '');
    setResolutionFiles([]);

    try {
      const [u, urls] = await Promise.all([
        fetchComplaintUpdates(c.id),
        Promise.all(
          (c.image_paths ?? []).map((p) => getSignedStorageUrl('complaint-images', p))
        ),
      ]);
      setUpdates(u);
      setImageUrls(urls.filter((x): x is string => Boolean(x)));
    } catch {
      setUpdates([]);
      setImageUrls([]);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !assignOfficialId) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await assignOfficialToComplaint(selected.id, assignOfficialId, assignNotes);
      await loadList();
      setSelected(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to assign official.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const fileErr = validateImageFiles(resolutionFiles);
    if (fileErr) {
      setActionError(fileErr);
      return;
    }

    setActionBusy(true);
    setActionError(null);
    try {
      await updateComplaintStatusSecure({
        complaintId: selected.id,
        newStatus: nextStatus,
        remarks,
        resolutionNotes: nextStatus === 'Resolved' ? resolutionNotes : undefined,
        resolutionFiles,
      });
      await loadList();
      setSelected(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Complaint Management</h1>
          <p className="text-sm text-slate-600">
            {isAdmin
              ? 'Filter complaints, assign Panchayat officials, and update resolution status.'
              : 'View and update complaints assigned to you.'}
          </p>
        </div>

        {/* Filters */}
        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadList()}
              placeholder="Search ID or title..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#16A34A] focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadList()}
            placeholder="Filter by village..."
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
          />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ComplaintCategory | 'All')}
            aria-label="Category filter"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ComplaintStatus | 'All')}
            aria-label="Status filter"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {error && <ErrorAlert message={error} onRetry={loadList} />}

        {loading ? (
          <LoadingState message="Loading complaints..." />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints found"
            description="No complaints match your current filter criteria."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Ref ID</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Village</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#14532D]">
                      {c.reference_id}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.title}</td>
                    <td className="px-4 py-3 text-slate-600">{c.village}</td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {c.assigned_official?.full_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openComplaint(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#14532D] hover:bg-emerald-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Management Modal */}
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-[#14532D]">
                    {selected.reference_id}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">{selected.title}</h2>
                  <p className="text-xs text-slate-500">
                    {selected.category} • {selected.village} • Citizen:{' '}
                    {selected.citizen?.full_name || 'N/A'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                >
                  Close
                </button>
              </div>

              <p className="mt-4 text-sm text-slate-700">{selected.description}</p>

              {imageUrls.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {imageUrls.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`Evidence ${idx + 1}`}
                      className="h-28 w-full rounded-lg border border-slate-200 object-cover"
                    />
                  ))}
                </div>
              )}

              {actionError && (
                <div className="mt-4">
                  <ErrorAlert message={actionError} />
                </div>
              )}

              {/* Assign Official (Admin only) */}
              {isAdmin && (
                <form
                  onSubmit={handleAssign}
                  className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <UserCheck className="h-4 w-4 text-[#16A34A]" />
                    <span>Assign Panchayat Official</span>
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={assignOfficialId}
                      onChange={(e) => setAssignOfficialId(e.target.value)}
                      required
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select Official...</option>
                      {officials.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.full_name} ({o.email})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      placeholder="Assignment notes (optional)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionBusy || !assignOfficialId}
                    className="rounded-lg bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-50"
                  >
                    Assign Official
                  </button>
                </form>
              )}

              {/* Update Status */}
              {ALLOWED_STATUS_TRANSITIONS[selected.status].length > 0 && (
                <form
                  onSubmit={handleStatusUpdate}
                  className="mt-5 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                >
                  <h3 className="text-sm font-bold text-[#14532D]">Update Status & Remarks</h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {ALLOWED_STATUS_TRANSITIONS[selected.status].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Official remarks (required)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  {nextStatus === 'Resolved' && (
                    <div className="space-y-3">
                      <textarea
                        rows={2}
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        placeholder="Resolution summary notes..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                        <Upload className="h-4 w-4 text-[#16A34A]" />
                        <span>
                          {resolutionFiles.length > 0
                            ? `${resolutionFiles.length} resolution photo(s) selected`
                            : 'Upload Resolution Photos (optional)'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => setResolutionFiles(Array.from(e.target.files ?? []))}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] disabled:opacity-50"
                  >
                    {actionBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Save Status Update</span>
                  </button>
                </form>
              )}

              {/* Audit History */}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Audit History
                </h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {updates.map((u) => (
                    <li key={u.id} className="rounded-lg bg-slate-50 p-2.5">
                      <span className="font-semibold text-slate-900">{u.new_status}</span> •{' '}
                      <span className="text-slate-500">
                        {new Date(u.created_at).toLocaleString()}
                      </span>
                      {u.remarks && <p className="mt-0.5 text-slate-700">{u.remarks}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
