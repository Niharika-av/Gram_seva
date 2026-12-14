import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  Menu,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = profile?.role === 'admin';

  const links = [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList },
    ...(isAdmin
      ? [
          { to: '/admin/citizens', label: 'Citizens', icon: Users },
          { to: '/admin/officials', label: 'Officials & Roles', icon: ShieldCheck },
        ]
      : []),
    { to: '/admin/reports', label: 'Reports & Export', icon: BarChart3 },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-1 gap-6 px-4 py-6">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block" aria-label="Admin sidebar navigation">
        <div className="sticky top-28 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {isAdmin ? 'Administrator Portal' : 'Official Portal'}
            </p>
            <p className="mt-0.5 truncate text-sm font-bold text-[#14532D]">
              {profile?.full_name || 'Panchayat Staff'}
            </p>
          </div>
          <nav className="space-y-1">
            {links.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[#14532D] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-[#14532D]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile Sidebar Toggle & Drawer */}
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-xs"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>{isAdmin ? 'Admin Menu' : 'Official Menu'}</span>
          </button>
        </div>

        {sidebarOpen && (
          <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:hidden">
            <nav className="grid gap-1 sm:grid-cols-2">
              {links.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                      active ? 'bg-[#14532D] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
