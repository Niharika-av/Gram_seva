import { CheckCircle2, Clock, MapPin, Star } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BeforeAfterComparison } from '../../components/ui/BeforeAfterComparison';
import { LocationPickerMap } from '../../components/ui/LocationPickerMap';
import { ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { getSignedStorageUrl } from '../../lib/supabase';
import {
  fetchComplaintById,
  fetchComplaintUpdates,
  fetchFeedbackForComplaint,
  submitComplaintFeedback,
} from '../../services/complaintsService';
import type { Complaint, ComplaintUpdate, FeedbackItem } from '../../types/database';

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem | null>(null);
  const [beforeUrls, setBeforeUrls] = useState<string[]>([]);
  const [afterUrls, setAfterUrls] = useState<string[]>([]);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isUnsatisfactory, setIsUnsatisfactory] = useState(false);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [c, u, f] = await Promise.all([
          fetchComplaintById(id),
          fetchComplaintUpdates(id),
          fetchFeedbackForComplaint(id),
        ]);
        if (!mounted) return;
        setComplaint(c);
        setUpdates(u);
        setFeedback(f);

        if (c) {
          const bUrls = (
            await Promise.all(
              (c.image_paths ?? []).map((p) => getSignedStorageUrl('complaint-images', p))
            )
          ).filter((u): u is string => Boolean(u));
          const aUrls = (
            await Promise.all(
              (c.resolution_image_paths ?? []).map((p) =>
                getSignedStorageUrl('resolution-images', p)
              )
            )
          ).filter((u): u is string => Boolean(u));
          if (mounted) {
            setBeforeUrls(bUrls);
            setAfterUrls(aUrls);
          }
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load complaint details.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint || !user) return;
    setSubmittingFeedback(true);
    try {
      const created = await submitComplaintFeedback({
        complaintId: complaint.id,
        citizenId: user.id,
        rating,
        comment,
        isUnsatisfactory,
      });
      setFeedback(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <LoadingState message="Loading complaint details..." />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ErrorAlert
          message={
            error || 'Complaint not found or you do not have permission to view this record.'
          }
        />
      </div>
    );
  }

  const canSubmitFeedback =
    user &&
    complaint.citizen_id === user.id &&
    complaint.status === 'Resolved' &&
    !feedback;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-lg bg-emerald-50 px-3 py-1 font-mono text-sm font-bold text-[#14532D]">
            {complaint.reference_id}
          </span>
          <div className="flex items-center gap-2">
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{complaint.title}</h1>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {complaint.description}
        </p>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-3">
          <div>
            <span className="block text-xs text-slate-500">Category</span>
            <span className="font-semibold text-slate-900">{complaint.category}</span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Village & Location</span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
              <MapPin className="h-3.5 w-3.5 text-[#16A34A]" />
              {complaint.village}
              {complaint.location ? ` (${complaint.location})` : ''}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Submitted On</span>
            <span className="font-semibold text-slate-900">
              {new Date(complaint.created_at).toLocaleString()}
            </span>
          </div>
        </div>

        {complaint.assigned_official && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="text-slate-500">Assigned Official: </span>
            <span className="font-semibold text-slate-900">
              {complaint.assigned_official.full_name}
            </span>
          </div>
        )}

        {complaint.resolution_notes && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <p className="font-semibold">Official Resolution Notes:</p>
            <p className="mt-1">{complaint.resolution_notes}</p>
            {complaint.resolved_at && (
              <p className="mt-1 text-xs text-emerald-700">
                Resolved on {new Date(complaint.resolved_at).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Photos & Before/After */}
      {(beforeUrls.length > 0 || afterUrls.length > 0) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-slate-900">Photographic Evidence</h2>
          {beforeUrls.length > 0 && afterUrls.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                Before & After Resolution Comparison
              </h3>
              <BeforeAfterComparison beforeUrl={beforeUrls[0]} afterUrl={afterUrls[0]} />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {beforeUrls.map((url, idx) => (
              <div key={`b-${idx}`} className="overflow-hidden rounded-xl border border-slate-200">
                <img src={url} alt={`Complaint evidence ${idx + 1}`} className="h-52 w-full object-cover" />
              </div>
            ))}
            {afterUrls.map((url, idx) => (
              <div key={`a-${idx}`} className="overflow-hidden rounded-xl border border-emerald-200">
                <img src={url} alt={`Resolution photo ${idx + 1}`} className="h-52 w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Map if coordinates exist */}
      {complaint.latitude != null && complaint.longitude != null && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <LocationPickerMap
            latitude={complaint.latitude}
            longitude={complaint.longitude}
            onChange={() => {}}
            readOnly
          />
        </div>
      )}

      {/* Chronological Timeline */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Status Timeline</h2>
        <ol className="mt-4 space-y-4 border-l-2 border-emerald-200 pl-5">
          {updates.map((u) => (
            <li key={u.id} className="relative">
              <span className="absolute -left-[27px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#16A34A] text-white">
                <Clock className="h-2.5 w-2.5" />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={u.new_status} />
                <span className="text-xs text-slate-500">
                  {new Date(u.created_at).toLocaleString()}
                </span>
                {u.actor && (
                  <span className="text-xs font-medium text-slate-600">
                    by {u.actor.full_name} ({u.actor.role})
                  </span>
                )}
              </div>
              {u.remarks && <p className="mt-1 text-sm text-slate-700">{u.remarks}</p>}
            </li>
          ))}
        </ol>
      </div>

      {/* Citizen Feedback */}
      {(feedback || canSubmitFeedback) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Citizen Feedback</h2>
          {feedback ? (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-5 w-5 ${
                      star <= feedback.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="ml-2 text-sm font-semibold text-slate-800">
                  {feedback.rating} / 5
                </span>
              </div>
              {feedback.comment && (
                <p className="mt-2 text-sm text-slate-700">{feedback.comment}</p>
              )}
              {feedback.is_unsatisfactory && (
                <p className="mt-2 text-xs font-semibold text-rose-700">
                  Marked as unsatisfactory resolution by citizen.
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-4">
              <div>
                <span className="block text-sm font-medium text-slate-700">Rating</span>
                <div className="mt-1 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="fb-comment" className="block text-sm font-medium text-slate-700">
                  Comments
                </label>
                <textarea
                  id="fb-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with the resolution..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={isUnsatisfactory}
                  onChange={(e) => setIsUnsatisfactory(e.target.checked)}
                  className="rounded accent-rose-600"
                />
                <span>Report unsatisfactory resolution</span>
              </label>
              <button
                type="submit"
                disabled={submittingFeedback}
                className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submittingFeedback ? 'Submitting...' : 'Submit Feedback'}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
