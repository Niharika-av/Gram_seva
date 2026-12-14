import { CheckCircle2, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ErrorAlert } from '../../components/ui/StateViews';
import { useAuth } from '../../contexts/AuthContext';
import { updateOwnProfile } from '../../services/complaintsService';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [wardNumber, setWardNumber] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setPhone(profile.phone ?? '');
      setVillage(profile.village ?? '');
      setWardNumber(profile.ward_number ?? '');
      setAddress(profile.address ?? '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSaved(false);
    setSaving(true);
    try {
      await updateOwnProfile(user.id, {
        full_name: fullName,
        phone,
        village,
        ward_number: wardNumber,
        address,
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#14532D]">My Profile</h1>
            <p className="text-sm text-slate-600">{profile?.email}</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-[#14532D]">
            {profile?.role || 'citizen'}
          </span>
        </div>

        {error && (
          <div className="mt-4">
            <ErrorAlert message={error} />
          </div>
        )}

        {saved && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
            <span>Profile updated successfully.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label htmlFor="p-name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="p-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-phone" className="block text-sm font-medium text-slate-700">
                Phone Number
              </label>
              <input
                id="p-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="p-village" className="block text-sm font-medium text-slate-700">
                Village
              </label>
              <input
                id="p-village"
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-ward" className="block text-sm font-medium text-slate-700">
                Ward Number
              </label>
              <input
                id="p-ward"
                type="text"
                value={wardNumber}
                onChange={(e) => setWardNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="p-addr" className="block text-sm font-medium text-slate-700">
                Address
              </label>
              <input
                id="p-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#16A34A] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15803D] disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
