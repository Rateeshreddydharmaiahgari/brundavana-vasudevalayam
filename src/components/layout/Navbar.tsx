import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, User, Heart, Bell, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import TempleLogo from '@/components/common/TempleLogo';
import { useAuth } from '@/context/AuthContext';
import { useTemple } from '@/context/TempleContext';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Seva & Pooja', to: '/seva' },
  { label: 'Darshanam', to: '/darshanam' },
  { label: 'Festivals', to: '/festivals' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAdmin } = useAuth();
  const { announcements } = useTemple();
  const location = useLocation();

  const pinnedAnnouncement = announcements.find((a) => a.is_pinned) ?? announcements[0];

  return (
    <header className="sticky top-0 z-50 no-print">
      {/* Subtle Top Announcement Bar */}
      {pinnedAnnouncement && (
        <div className="bg-[#2D1B10] text-[#FFF9ED] border-b border-[#D5A34B]/25">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-center gap-2 text-xs sm:text-[13px]">
            <Bell className="h-3.5 w-3.5 text-[#D5A34B] shrink-0" />
            <p className="truncate text-[#FFF9ED]/90">
              <span className="font-semibold text-[#D5A34B] mr-1.5">
                {pinnedAnnouncement.title}:
              </span>
              {pinnedAnnouncement.message}
            </p>
          </div>
        </div>
      )}

      {/* Main Navigation Bar */}
      <nav
        aria-label="Primary Temple Navigation"
        className="bg-[#FFF9ED]/95 backdrop-blur-md border-b border-[#D5A34B]/25 shadow-sm"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between gap-4">
            <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
              <TempleLogo variant="dark" />
            </Link>

            {/* Desktop Links */}
            <div className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-[#49301D] bg-[#D5A34B]/18 font-semibold'
                        : 'text-[#49301D]/80 hover:text-[#2D1B10] hover:bg-[#D5A34B]/10'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>

            {/* Right CTAs */}
            <div className="hidden lg:flex items-center gap-2.5">
              <Link
                to="/donate"
                className="btn-primary-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm"
              >
                <Heart className="h-4 w-4" />
                <span>Donate</span>
              </Link>

              {isAdmin && (
                <Link
                  to="/admin/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#49301D]/30 bg-[#49301D]/10 px-3.5 py-2.5 text-sm font-medium text-[#2D1B10] hover:bg-[#49301D]/20 transition"
                >
                  <ShieldCheck className="h-4 w-4 text-[#49301D]" />
                  <span>Admin</span>
                </Link>
              )}

              {user ? (
                <Link
                  to="/dashboard"
                  className="btn-primary-brown inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm"
                >
                  <User className="h-4 w-4 text-[#D5A34B]" />
                  <span>My Account</span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="btn-outline-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm"
                >
                  <User className="h-4 w-4" />
                  <span>Devotee Login</span>
                </Link>
              )}
            </div>

            {/* Mobile Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center rounded-xl border border-[#D5A34B]/40 p-2.5 text-[#2D1B10] hover:bg-[#D5A34B]/15 cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:hidden overflow-hidden border-t border-[#D5A34B]/20 bg-[#FFF9ED]"
            >
              <div className="space-y-1 px-4 pt-3 pb-5">
                {NAV_LINKS.map((item) => {
                  const active =
                    item.to === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`block rounded-xl px-4 py-3 text-sm font-medium ${
                        active
                          ? 'bg-[#D5A34B]/20 text-[#2D1B10] font-semibold'
                          : 'text-[#49301D] hover:bg-[#D5A34B]/10'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}

                <div className="pt-3 mt-3 border-t border-[#D5A34B]/20 flex flex-col gap-2.5">
                  <Link
                    to="/donate"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary-gold rounded-xl px-4 py-3 text-sm text-center inline-flex items-center justify-center gap-2"
                  >
                    <Heart className="h-4 w-4" />
                    Donate Now
                  </Link>

                  {user ? (
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary-brown rounded-xl px-4 py-3 text-sm text-center inline-flex items-center justify-center gap-2"
                    >
                      <User className="h-4 w-4 text-[#D5A34B]" />
                      Devotee Dashboard
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-outline-gold rounded-xl px-4 py-3 text-sm text-center inline-flex items-center justify-center gap-2"
                    >
                      <User className="h-4 w-4" />
                      Devotee Login (Mobile OTP)
                    </Link>
                  )}

                  {isAdmin && (
                    <Link
                      to="/admin/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-[#49301D]/10 px-4 py-3 text-sm font-medium text-[#2D1B10] text-center"
                    >
                      Open Admin Portal
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
