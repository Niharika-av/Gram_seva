import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { EmptyState, ErrorAlert, LoadingState } from '../../components/ui/StateViews';
import { fetchProfilesByRole, promoteUserRoleSecure } from '../../services/complaintsService';
import type { Profile, UserRole } from '../../types/database';

export function AdminOfficialsPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProfilesByRole();
      setProfiles(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setBusyId(userId);
    setError(null);
    try {
      await promoteUserRoleSecure(userId, newRole);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user role.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Officials & Role Management</h1>
          <p className="text-sm text-slate-600">
            Promote authorized Panchayat staff to Official or Admin roles using database-enforced
            RPCs.
          </p>
        </div>

        {error && <ErrorAlert message={error} onRetry={load} />}

        {loading ? (
          <LoadingState message="Loading user accounts..." />
        ) : profiles.length === 0 ? (
          <EmptyState
            title="No users found"
            description="Registered users will appear here for role management."
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Current Role</th>
                  <th className="px-4 py-3 text-right">Change Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-[#14532D]" />
                        <span>{p.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.email}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-[#14532D]">
                        {p.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <select
                        value={p.role}
                        disabled={busyId === p.id}
                        onChange={(e) => handleRoleChange(p.id, e.target.value as UserRole)}
                        aria-label={`Change role for ${p.full_name}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="citizen">citizen</option>
                        <option value="official">official</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
