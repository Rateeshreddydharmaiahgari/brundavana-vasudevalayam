import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Clock, Lock, ExternalLink } from 'lucide-react';
import TempleLogo from '@/components/common/TempleLogo';
import { useTemple } from '@/context/TempleContext';

export default function Footer() {
  const { settings, timings } = useTemple();
  const displayTimings = timings.slice(0, 4);

  const socialEntries = [
    { label: 'Facebook', url: settings?.social_links?.facebook },
    { label: 'Instagram', url: settings?.social_links?.instagram },
    { label: 'YouTube', url: settings?.social_links?.youtube },
    { label: 'WhatsApp', url: settings?.social_links?.whatsapp },
  ].filter((s) => Boolean(s.url));

  return (
    <footer className="bg-[#2D1B10] text-[#FFF9ED] border-t-4 border-[#D5A34B] no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div>
            <TempleLogo variant="light" />
            <p className="mt-4 text-sm text-[#FFF9ED]/75 leading-relaxed">
              {settings?.subtitle ||
                'A Sacred Sanctuary of Devotion, Peace & Traditional Temple Worship.'}
            </p>
            {socialEntries.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {socialEntries.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D5A34B]/35 px-3 py-1.5 text-xs text-[#D5A34B] hover:bg-[#D5A34B]/15 transition"
                  >
                    {social.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#D5A34B]">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FFF9ED]/80">
              {[
                { label: 'About the Temple', to: '/about' },
                { label: 'Seva & Pooja Bookings', to: '/seva' },
                { label: 'Darshanam Information', to: '/darshanam' },
                { label: 'Festivals & Events', to: '/festivals' },
                { label: 'Temple Gallery', to: '/gallery' },
                { label: 'Online Donations', to: '/donate' },
                { label: 'Devotee Portal', to: '/dashboard' },
              ].map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="hover:text-[#D5A34B] transition-colors inline-flex items-center gap-1.5"
                  >
                    <span className="h-1 w-1 rounded-full bg-[#D5A34B]/70" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Daily Timings */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#D5A34B]">Temple Timings</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#FFF9ED]/80">
              {displayTimings.length > 0 ? (
                displayTimings.map((slot) => (
                  <li key={slot.id} className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-[#D5A34B] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-[#FFF9ED]">{slot.title}</div>
                      <div className="text-xs text-[#FFF9ED]/65">
                        {slot.start_time}
                        {slot.end_time ? ` – ${slot.end_time}` : ''}
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#FFF9ED]/65">
                  Timings are managed dynamically via the Temple Admin Portal.
                </li>
              )}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#D5A34B]">Temple Office</h3>
            <ul className="mt-4 space-y-3 text-sm text-[#FFF9ED]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#D5A34B] shrink-0 mt-0.5" />
                <span>
                  {settings?.address}
                  {settings?.city_state ? `, ${settings.city_state}` : ''}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#D5A34B] shrink-0 mt-0.5" />
                <span>{settings?.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-[#D5A34B] shrink-0 mt-0.5" />
                <span className="break-all">{settings?.email}</span>
              </li>
            </ul>
            <Link
              to="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#D5A34B]/50 px-4 py-2 text-xs font-medium text-[#D5A34B] hover:bg-[#D5A34B]/15 transition"
            >
              Contact Temple Office
            </Link>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#D5A34B]/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF9ED]/60">
          <p>
            © {new Date().getFullYear()} {settings?.temple_name || 'BRUNDAVANA VASUDEVALAYAM'}. All
            rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <Link to="/contact" className="hover:text-[#D5A34B] transition">
              Contact & Location
            </Link>
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1 hover:text-[#D5A34B] transition"
            >
              <Lock className="h-3 w-3" />
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
