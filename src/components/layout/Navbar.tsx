import { Bell, Globe, Landmark, LogOut, Menu, Shield, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { fetchNotifications } from '../../services/complaintsService';
import { SupabaseConfigBanner } from '../ui/StateViews';

export function Navbar() {
  const { user, profile, signOut, isConfigured } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setUnreadCount(0);
      return;
    }

    let mounted = true;
    const loadCount = async () => {
      try {
        const items = await fetchNotifications(user.id);
        if (mounted) {
          setUnreadCount(items.filter((n) => !n.is_read).length);
        }
      } catch {
        // ignore
      }
    };

    loadCount();

    const channel = supabase
      .channel(`navbar-notifications-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => {
          loadCount();
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    setMobileOpen(false);
    navigate('/');
  };

  const isStaff = profile?.role === 'admin' || profile?.role === 'official';

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/track', label: t.nav.track },
    ...(user && profile?.role === 'citizen'
      ? [
          { to: '/dashboard', label: t.nav.dashboard },
          { to: '/submit-complaint', label: t.nav.submit },
          { to: '/my-complaints', label: t.nav.myComplaints },
        ]
      : []),
    ...(isStaff ? [{ to: '/admin', label: t.nav.admin }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
      {!isConfigured && <SupabaseConfigBanner />}
      <div className="bg-[#14532D] px-4 py-1.5 text-xs text-emerald-100">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span>Government of India • Gram Panchayat Digital Initiative</span>
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-0.5 font-medium text-white transition hover:bg-white/20"
            aria-label="Switch language between English and Kannada"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language === 'en' ? 'ಕನ್ನಡ' : 'English'}</span>
          </button>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3" aria-label="Main navigation">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14532D] text-white shadow-sm">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-bold leading-tight text-[#14532D]">
              {t.brand}
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              {t.brandSubtitle}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-50 text-[#14532D]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right Actions */}
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-[#14532D]"
                aria-label={`${t.nav.notifications} (${unreadCount} unread)`}
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#16A34A] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <User className="h-4 w-4 text-[#14532D]" />
                <span className="max-w-28 truncate">{profile?.full_name || t.nav.profile}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.nav.logout}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/admin-login"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                <Shield className="h-4 w-4 text-[#14532D]" />
                <span>{t.nav.admin}</span>
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-[#14532D] px-3.5 py-1.5 text-sm font-semibold text-[#14532D] hover:bg-emerald-50"
              >
                {t.nav.login}
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#16A34A] px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs hover:bg-[#15803D]"
              >
                {t.nav.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  location.pathname === link.to
                    ? 'bg-emerald-50 text-[#14532D]'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  to="/notifications"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  <span>{t.nav.notifications}</span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#16A34A] px-2 py-0.5 text-xs font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  {t.nav.profile}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-2 w-full rounded-lg bg-slate-100 px-3 py-2.5 text-left text-sm font-semibold text-slate-800"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <div className="mt-3 flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[#14532D] px-3 py-2 text-center text-sm font-semibold text-[#14532D]"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-[#16A34A] px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  {t.nav.register}
                </Link>
                <Link
                  to="/admin-login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-slate-100 px-3 py-2 text-center text-sm font-medium text-slate-700"
                >
                  {t.nav.admin}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
