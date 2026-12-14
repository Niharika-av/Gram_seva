import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  HelpCircle,
  Lightbulb,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import type { ComplaintCategory } from '../types/database';

const CATEGORY_CARDS: {
  key: ComplaintCategory;
  icon: typeof Route;
  color: string;
}[] = [
  { key: 'Roads', icon: Route, color: 'bg-emerald-50 text-[#14532D]' },
  { key: 'Water Supply', icon: Droplets, color: 'bg-sky-50 text-sky-700' },
  { key: 'Sanitation', icon: Trash2, color: 'bg-amber-50 text-amber-700' },
  { key: 'Drainage', icon: Waves, color: 'bg-indigo-50 text-indigo-700' },
  { key: 'Streetlights', icon: Lightbulb, color: 'bg-yellow-50 text-yellow-700' },
  { key: 'Other', icon: HelpCircle, color: 'bg-slate-100 text-slate-700' },
];

export function HomePage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const registerTarget = user
    ? profile?.role === 'citizen'
      ? '/submit-complaint'
      : '/admin'
    : '/submit-complaint';

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#14532D] via-[#166534] to-[#0f3f22] px-4 py-16 text-white sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-emerald-100 backdrop-blur-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              {t.hero.badge}
            </span>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-white sm:text-5xl">
              {t.hero.title}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-emerald-100 sm:text-lg">
              {t.hero.subtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={registerTarget}
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#22C55E]"
              >
                <span>{t.hero.registerBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <Search className="h-4 w-4" />
                <span>{t.hero.trackBtn}</span>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Direct Panchayat Access
              </p>
              <p className="mt-2 text-2xl font-bold text-white">100% Digital</p>
              <p className="mt-1 text-sm text-emerald-100">
                Paperless grievance filing with photo evidence and GPS coordinates.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Real-Time Tracking
              </p>
              <p className="mt-2 text-2xl font-bold text-white">GS-YYYY-NNNNN</p>
              <p className="mt-1 text-sm text-emerald-100">
                Unique database-generated reference ID for every registered complaint.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Verified Resolution
              </p>
              <p className="mt-2 text-2xl font-bold text-white">Before & After</p>
              <p className="mt-1 text-sm text-emerald-100">
                Officials upload resolution photos and citizens rate the outcome.
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Bilingual Portal
              </p>
              <p className="mt-2 text-2xl font-bold text-white">English / ಕನ್ನಡ</p>
              <p className="mt-1 text-sm text-emerald-100">
                Accessible interface built for every citizen in the village.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.categories.title}</h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">{t.categories.subtitle}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                to={`/submit-complaint?category=${encodeURIComponent(item.key)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-[#16A34A] hover:shadow-md"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-[#14532D]">
                  {t.categories[item.key]}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Report {item.key.toLowerCase()} issues in your ward or village directly to the
                  Panchayat.
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white px-4 py-16">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.howItWorks.title}</h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">{t.howItWorks.subtitle}</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: t.howItWorks.step1Title, desc: t.howItWorks.step1Desc },
              { title: t.howItWorks.step2Title, desc: t.howItWorks.step2Desc },
              { title: t.howItWorks.step3Title, desc: t.howItWorks.step3Desc },
              { title: t.howItWorks.step4Title, desc: t.howItWorks.step4Desc },
            ].map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
              >
                <CheckCircle2 className="h-7 w-7 text-[#16A34A]" />
                <h3 className="mt-4 text-base font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16">
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 sm:p-12">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                <Sparkles className="h-4 w-4 text-[#16A34A]" />
                About GramSeva
              </span>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                Built for Accountable Rural Public Service
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
                GramSeva bridges the gap between village residents and Gram Panchayat officials.
                Every complaint is secured with database-enforced access control, immutable audit
                trails, official assignment tracking, and citizen satisfaction feedback.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="rounded-xl bg-[#14532D] px-6 py-3 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                Create Citizen Account
              </Link>
              <Link
                to="/admin-login"
                className="rounded-xl border border-[#14532D] bg-white px-6 py-3 text-sm font-semibold text-[#14532D] hover:bg-emerald-50"
              >
                Panchayat Official Login
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
