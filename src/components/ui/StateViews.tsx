import { AlertCircle, Inbox, Loader2, ShieldAlert } from 'lucide-react';
import React from 'react';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-8 w-8 animate-spin text-[#16A34A]" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#14532D]">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorAlert({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900"
      role="alert"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <div className="flex-1 text-sm">
        <p className="font-medium">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function SupabaseConfigBanner() {
  return (
    <div
      className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-amber-950"
      role="status"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 text-xs sm:text-sm">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
        <span>
          <strong>Supabase not connected:</strong> Add{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
            VITE_SUPABASE_PUBLISHABLE_KEY
          </code>{' '}
          to <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code>{' '}
          and run the SQL migrations in <code className="font-mono text-xs">supabase/migrations/</code>.
        </span>
      </div>
    </div>
  );
}
