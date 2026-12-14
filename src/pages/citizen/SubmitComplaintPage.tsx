import { CheckCircle2, ImagePlus, Loader2, X } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LocationPickerMap } from '../../components/ui/LocationPickerMap';
import { ErrorAlert } from '../../components/ui/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { createComplaint, validateImageFiles } from '../../services/complaintsService';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  type Complaint,
  type ComplaintCategory,
  type ComplaintPriority,
} from '../../types/database';

export function SubmitComplaintPage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  const paramCat = searchParams.get('category') as ComplaintCategory | null;
  const initialCategory: ComplaintCategory =
    paramCat && COMPLAINT_CATEGORIES.includes(paramCat) ? paramCat : 'Roads';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>(initialCategory);
  const [village, setVillage] = useState(profile?.village ?? '');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdComplaint, setCreatedComplaint] = useState<Complaint | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    const combined = [...files, ...selected].slice(0, 4);
    const validationErr = validateImageFiles(combined);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    setFiles(combined);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    setError(null);

    if (title.trim().length < 5) {
      setError('Complaint title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please provide a detailed description (at least 10 characters).');
      return;
    }
    if (village.trim().length < 2) {
      setError('Please enter your village name.');
      return;
    }

    const fileErr = validateImageFiles(files);
    if (fileErr) {
      setError(fileErr);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createComplaint({
        citizenId: user.id,
        title,
        description,
        category,
        village,
        location,
        latitude,
        longitude,
        priority,
        files,
      });
      setCreatedComplaint(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdComplaint) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#16A34A]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#14532D]">Complaint Registered!</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your grievance has been recorded and sent to the Gram Panchayat. Save your Reference ID
            for tracking:
          </p>
          <div className="mt-5 inline-block rounded-xl border border-emerald-200 bg-emerald-50 px-6 py-3 font-mono text-xl font-bold text-[#14532D]">
            {createdComplaint.reference_id}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={`/complaints/${createdComplaint.id}`}
              className="rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              View Complaint Details
            </Link>
            <Link
              to="/my-complaints"
              className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go to My Complaints
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-[#14532D]">{t.nav.submit}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Provide accurate details and photos so Panchayat officials can resolve the issue quickly.
        </p>

        {error && (
          <div className="mt-4">
            <ErrorAlert message={error} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="c-title" className="block text-sm font-medium text-slate-700">
              {t.forms.complaintTitle} *
            </label>
            <input
              id="c-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Broken water pipeline near Main School"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="c-category" className="block text-sm font-medium text-slate-700">
                {t.forms.category} *
              </label>
              <select
                id="c-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categoryLabels[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="c-village" className="block text-sm font-medium text-slate-700">
                {t.forms.village} *
              </label>
              <input
                id="c-village"
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Village name"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="c-priority" className="block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="c-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="c-location" className="block text-sm font-medium text-slate-700">
              {t.forms.location}
            </label>
            <input
              id="c-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ward number, street name, or nearby landmark"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="c-desc" className="block text-sm font-medium text-slate-700">
              {t.forms.description} *
            </label>
            <textarea
              id="c-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem in detail, how long it has persisted, and its impact..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#16A34A] focus:outline-none"
            />
          </div>

          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700">{t.forms.photos}</label>
            <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-[#16A34A] hover:bg-emerald-50/30">
              <ImagePlus className="h-7 w-7 text-[#16A34A]" />
              <span className="mt-2 text-sm font-medium text-slate-700">
                Click to select JPG, PNG, or WEBP images
              </span>
              <span className="mt-0.5 text-xs text-slate-500">Maximum 4 files, 5 MB each</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {files.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={URL.createObjectURL(f)}
                      alt={f.name}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      aria-label={`Remove ${f.name}`}
                      className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15803D] disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{submitting ? 'Submitting Complaint...' : 'Submit Complaint'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
