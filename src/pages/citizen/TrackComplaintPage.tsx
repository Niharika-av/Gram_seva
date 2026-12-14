import { CheckCircle2, Lock, Search } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { getSignedStorageUrl } from '../../lib/supabase';
import {
  fetchComplaintByReferenceId,
  fetchComplaintUpdates,
} from '../../services/complaintsService';
import type { Complaint, ComplaintStatus, ComplaintUpdate } from '../../types/database';

const PROGRESS_STEPS: ComplaintStatus[] = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Resolved',
];

export function TrackComplaintPage() {
  const { user } = useAuth();
  const [refId, setRefId] = useState('');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [resolutionUrls, setResolutionUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refId.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const found = await fetchComplaintByReferenceId(refId);
      setComplaint(found);
      if (found) {
        const [u, urls] = await Promise.all([
          fetchComplaintUpdates(found.id),
          Promise.all(
            (found.resolution_image_paths ?? []).map((p) =>
              getSignedStorageUrl('resolution-images', p)
            )
          ),
        ]);
        setUpdates(u);
        setResolutionUrls(urls.filter((x): x is string => Boolean(x)));
      } else {
        setUpdates([]);
        setResolutionUrls([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to track complaint.');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = complaint
    ? PROGRESS_STEPS.indexOf(complaint.status)
    : -1;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-[#14532D]">Track Complaint Status</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your unique Reference ID (e.g., <span className="font-mono">GS-2026-00001</span>) to
          view live progress.
        </p>

        {!user && (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              For citizen privacy, please{' '}
              <Link to="/login" className="font-semibold underline">
                sign in
              </Link>{' '}
              to track your authorized complaints.
            </span>
          </div>
        )}

        <form onSubmit={handleTrack} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              required
              value={refId}
              onChange={(e) => setRefId(e.target.value)}
              placeholder="Enter Reference ID (GS-2026-00001)"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 font-mono text-sm uppercase focus:border-[#16A34A] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#16A34A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#15803D] disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Track Status'}
          </button>
        </form>
      </div>

      {error && <ErrorAlert message={error} />}
      {loading && <LoadingState message="Fetching live complaint status..." />}

      {!loading && searched && !complaint && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-base font-semibold text-slate-900">
            No authorized complaint found for "{refId.toUpperCase()}"
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Verify your Reference ID and ensure you are signed in with the account that submitted
            the complaint.
          </p>
        </div>
      )}

      {!loading && complaint && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="font-mono text-xs font-bold text-[#14532D]">
                {complaint.reference_id}
              </span>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{complaint.title}</h2>
              <p className="text-xs text-slate-500">
                {complaint.category} • {complaint.village}
                {complaint.location ? ` (${complaint.location})` : ''} • Submitted{' '}
                {new Date(complaint.created_at).toLocaleDateString()}
              </p>
            </div>
            <StatusBadge status={complaint.status} />
          </div>

          {/* Progress Stepper */}
          {complaint.status !== 'Rejected' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PROGRESS_STEPS.map((step, idx) => {
                const completed = currentStepIndex >= idx;
                return (
                  <div
                    key={step}
                    className={`rounded-xl border p-3 text-center ${
                      completed
                        ? 'border-emerald-300 bg-emerald-50 text-[#14532D]'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <CheckCircle2
                      className={`mx-auto h-5 w-5 ${
                        completed ? 'text-[#16A34A]' : 'text-slate-300'
                      }`}
                    />
                    <p className="mt-1.5 text-xs font-semibold">{step}</p>
                  </div>
                );
              })}
            </div>
          )}

          {complaint.assigned_official && (
            <p className="text-sm text-slate-700">
              <strong>Assigned Official:</strong> {complaint.assigned_official.full_name}
            </p>
          )}

          {complaint.resolution_notes && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <strong>Resolution Notes:</strong> {complaint.resolution_notes}
            </div>
          )}

          {resolutionUrls.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-800">Resolution Photos</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {resolutionUrls.map((u, i) => (
                  <img
                    key={i}
                    src={u}
                    alt={`Resolution ${i + 1}`}
                    className="h-44 w-full rounded-xl border border-slate-200 object-cover"
                  />
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-slate-900">Chronological History</h3>
            <ul className="mt-3 space-y-3 border-l-2 border-emerald-200 pl-4">
              {updates.map((u) => (
                <li key={u.id} className="text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={u.new_status} />
                    <span className="text-xs text-slate-500">
                      {new Date(u.created_at).toLocaleString()}
                    </span>
                  </div>
                  {u.remarks && <p className="mt-1 text-slate-700">{u.remarks}</p>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
