import { Landmark, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-[#14532D] text-emerald-50">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#14532D]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold text-white">{t.brand}</span>
              <span className="block text-xs text-emerald-200">{t.brandSubtitle}</span>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">
            Empowering rural citizens with transparent, accountable, and timely grievance redressal
            for every Gram Panchayat.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h3>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100">
            <li>
              <Link to="/" className="hover:text-white hover:underline">
                {t.nav.home}
              </Link>
            </li>
            <li>
              <Link to="/submit-complaint" className="hover:text-white hover:underline">
                {t.nav.submit}
              </Link>
            </li>
            <li>
              <Link to="/track" className="hover:text-white hover:underline">
                {t.nav.track}
              </Link>
            </li>
            <li>
              <Link to="/admin-login" className="hover:text-white hover:underline">
                {t.nav.admin}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Services</h3>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100">
            <li>Roads & Infrastructure</li>
            <li>Drinking Water Supply</li>
            <li>Sanitation & Drainage</li>
            <li>Streetlights & Civic Amenities</li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
            Panchayat Helpdesk
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-emerald-100">
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>Gram Panchayat Bhavan, Main Road</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>1800-XXX-GRAM (Toll Free)</span>
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>support@gramseva.gov.in</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-emerald-800/80 px-4 py-4 text-center text-xs text-emerald-200">
        © {new Date().getFullYear()} GramSeva – Digital Complaint Portal for Gram Panchayat. All rights reserved.
      </div>
    </footer>
  );
}
