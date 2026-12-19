import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Flame,
  Calendar,
  Heart,
  LogOut,
  Save,
  Loader2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { fetchDevoteeHistory } from '@/services/templeService';
import { EmptyState, LoadingSpinner } from '@/components/common/LoadingState';
import type { DarshanamBooking, Donation, SevaBooking } from '@/types/database';
import {
  BOOKING_STATUS_STYLES,
  formatDate,
  formatDateTime,
  formatINR,
  formatINRStrict,
  getTodayISO,
} from '@/utils/formatters';

export default function DevoteeDashboardPage() {
  const { user, profile, refreshProfile, signOut } = useAuth();

  const [tab, setTab] = useState<'overview' | 'seva' | 'darshanam' | 'donations' | 'profile'>(
    'overview',
  );
  const [loading, setLoading] = useState(true);
  const [sevaBookings, setSevaBookings] = useState<SevaBooking[]>([]);
  const [darshanamBookings, setDarshanamBookings] = useState<DarshanamBooking[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);

  // Profile edit form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [gotra, setGotra] = useState('');
  const [nakshatra, setNakshatra] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetchDevoteeHistory(user.id)
      .then((res) => {
        setSevaBookings(res.sevaBookings);
        setDarshanamBookings(res.darshanamBookings);
        setDonations(res.donations);
      })
      .catch(() => toast.error('Could not load your temple history.'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setEmail(profile.email || '');
      setGotra(profile.gotra || '');
      setNakshatra(profile.nakshatra || '');
      setAddress(profile.address || '');
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim() || null,
        email: email.trim() || null,
        gotra: gotra.trim() || null,
        nakshatra: nakshatra.trim() || null,
        address: address.trim() || null,
      })
      .eq('id', user.id);
    setSavingProfile(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success('Devotee profile updated.');
  };

  const todayISO = getTodayISO();
  const upcomingSevas = sevaBookings.filter(
    (b) => b.preferred_date >= todayISO && !['rejected', 'cancelled'].includes(b.status),
  );
  const upcomingDarshanam = darshanamBookings.filter(
    (b) => b.preferred_date >= todayISO && !['rejected', 'cancelled'].includes(b.status),
  );

  return (
    <div className="bg-[#FFF9ED] min-h-[82vh] py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Devotee Header */}
        <div className="rounded-3xl bg-gradient-to-r from-[#49301D] to-[#2D1B10] p-6 sm:p-8 text-[#FFF9ED] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D5A34B]/20 border border-[#D5A34B]/50 text-[#D5A34B]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-[#D5A34B] font-semibold">
                Devotee Account
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold">
                {profile?.full_name || 'Namaskaram, Devotee'}
              </h1>
              <p className="text-xs sm:text-sm text-[#FFF9ED]/75 mt-0.5">
                {profile?.phone || user?.phone || user?.email}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/seva" className="btn-primary-gold rounded-xl px-4 py-2.5 text-xs sm:text-sm">
              Book Seva
            </Link>
            <Link
              to="/darshanam"
              className="rounded-xl border border-[#D5A34B]/50 px-4 py-2.5 text-xs sm:text-sm text-[#FFF9ED] hover:bg-[#D5A34B]/15 transition"
            >
              Book Darshanam
            </Link>
            <button
              type="button"
              onClick={() => signOut()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs sm:text-sm text-[#FFF9ED] hover:bg-white/20 transition cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="mt-4 flex items-center gap-2 text-xs text-[#49301D]/70">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          <span>
            Protected by Row Level Security — only bookings and donations linked to your verified
            account are displayed here.
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-7 flex flex-wrap gap-2 border-b border-[#D5A34B]/25 pb-3">
          {[
            { id: 'overview', label: 'Upcoming & Summary', icon: Clock },
            { id: 'seva', label: `Seva Bookings (${sevaBookings.length})`, icon: Flame },
            {
              id: 'darshanam',
              label: `Darshanam (${darshanamBookings.length})`,
              icon: Calendar,
            },
            { id: 'donations', label: `Donations (${donations.length})`, icon: Heart },
            { id: 'profile', label: 'My Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#49301D] text-[#FFF9ED] shadow'
                    : 'bg-white text-[#49301D] border border-[#D5A34B]/25 hover:bg-[#D5A34B]/15'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="mt-8">
          {loading ? (
            <LoadingSpinner label="Loading your personal temple records..." />
          ) : tab === 'overview' ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="temple-card rounded-2xl p-6">
                  <div className="text-xs uppercase tracking-wider text-[#B88945] font-semibold">
                    Upcoming Bookings
                  </div>
                  <div className="mt-2 font-serif text-3xl font-bold text-[#2D1B10]">
                    {upcomingSevas.length + upcomingDarshanam.length}
                  </div>
                  <p className="mt-1 text-xs text-[#49301D]/70">
                    {upcomingSevas.length} Seva · {upcomingDarshanam.length} Darshanam
                  </p>
                </div>
                <div className="temple-card rounded-2xl p-6">
                  <div className="text-xs uppercase tracking-wider text-[#B88945] font-semibold">
                    Total Bookings
                  </div>
                  <div className="mt-2 font-serif text-3xl font-bold text-[#2D1B10]">
                    {sevaBookings.length + darshanamBookings.length}
                  </div>
                  <p className="mt-1 text-xs text-[#49301D]/70">All-time account reservations</p>
                </div>
                <div className="temple-card rounded-2xl p-6">
                  <div className="text-xs uppercase tracking-wider text-[#B88945] font-semibold">
                    Verified Donations
                  </div>
                  <div className="mt-2 font-serif text-3xl font-bold text-[#2D1B10]">
                    {formatINRStrict(
                      donations
                        .filter((d) => d.payment_status === 'verified')
                        .reduce((sum, d) => sum + Number(d.amount), 0),
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#49301D]/70">
                    {donations.filter((d) => d.payment_status === 'verified').length} verified
                    receipt(s)
                  </p>
                </div>
              </div>

              <div className="temple-card rounded-2xl p-6">
                <h2 className="font-serif text-xl font-bold text-[#2D1B10]">Upcoming Schedule</h2>
                {upcomingSevas.length === 0 && upcomingDarshanam.length === 0 ? (
                  <p className="mt-3 text-sm text-[#49301D]/70">
                    You have no upcoming Seva or Darshanam reservations scheduled yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {upcomingSevas.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-mono text-xs font-semibold text-[#B88945]">
                            {b.booking_reference} · SEVA
                          </div>
                          <div className="font-serif text-lg font-bold text-[#2D1B10]">
                            {b.seva_name_snapshot}
                          </div>
                          <div className="text-xs text-[#49301D]/75">
                            {formatDate(b.preferred_date)} · {b.participants} participant(s)
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                            BOOKING_STATUS_STYLES[b.status] || ''
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                    ))}
                    {upcomingDarshanam.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-mono text-xs font-semibold text-[#B88945]">
                            {b.booking_reference} · DARSHANAM
                          </div>
                          <div className="font-serif text-lg font-bold text-[#2D1B10]">
                            {b.category_name_snapshot}
                          </div>
                          <div className="text-xs text-[#49301D]/75">
                            {formatDate(b.preferred_date)} · {b.preferred_slot} ({b.devotee_count}{' '}
                            devotee)
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                            BOOKING_STATUS_STYLES[b.status] || ''
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : tab === 'seva' ? (
            sevaBookings.length === 0 ? (
              <EmptyState
                title="No Seva Bookings Yet"
                description="Your future Seva bookings submitted while signed in will appear here with reference numbers."
                action={
                  <Link to="/seva" className="btn-primary-gold rounded-xl px-5 py-2.5 text-sm">
                    Explore Seva & Pooja
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {sevaBookings.map((b) => (
                  <div
                    key={b.id}
                    className="temple-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-mono text-xs font-semibold text-[#B88945]">
                        {b.booking_reference}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#2D1B10]">
                        {b.seva_name_snapshot}
                      </h3>
                      <p className="text-xs text-[#49301D]/80">
                        Date: <strong>{formatDate(b.preferred_date)}</strong> · Participants:{' '}
                        <strong>{b.participants}</strong> · Amount:{' '}
                        <strong>{formatINR(Number(b.amount_snapshot))}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                          BOOKING_STATUS_STYLES[b.status] || ''
                        }`}
                      >
                        {b.status}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium uppercase ${
                          BOOKING_STATUS_STYLES[b.payment_status] || ''
                        }`}
                      >
                        {b.payment_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'darshanam' ? (
            darshanamBookings.length === 0 ? (
              <EmptyState
                title="No Darshanam Bookings Yet"
                description="Reserve a Darshanam slot while signed in to track your visit history here."
                action={
                  <Link
                    to="/darshanam"
                    className="btn-primary-gold rounded-xl px-5 py-2.5 text-sm"
                  >
                    Book Darshanam
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {darshanamBookings.map((b) => (
                  <div
                    key={b.id}
                    className="temple-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-mono text-xs font-semibold text-[#B88945]">
                        {b.booking_reference}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#2D1B10]">
                        {b.category_name_snapshot}
                      </h3>
                      <p className="text-xs text-[#49301D]/80">
                        Date: <strong>{formatDate(b.preferred_date)}</strong> · Slot:{' '}
                        <strong>{b.preferred_slot}</strong> · Devotees:{' '}
                        <strong>{b.devotee_count}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                          BOOKING_STATUS_STYLES[b.status] || ''
                        }`}
                      >
                        {b.status}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-medium uppercase ${
                          BOOKING_STATUS_STYLES[b.payment_status] || ''
                        }`}
                      >
                        {b.payment_status.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tab === 'donations' ? (
            donations.length === 0 ? (
              <EmptyState
                title="No Donation Records Yet"
                description="Verified donations made while signed in will appear here with official receipt numbers."
                action={
                  <Link to="/donate" className="btn-primary-gold rounded-xl px-5 py-2.5 text-sm">
                    Make a Donation
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {donations.map((d) => (
                  <div
                    key={d.id}
                    className="temple-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="font-mono text-xs font-semibold text-[#B88945]">
                        {d.receipt_number || d.transaction_reference}
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#2D1B10]">
                        {d.category} — {formatINRStrict(Number(d.amount))}
                      </h3>
                      <p className="text-xs text-[#49301D]/75">
                        {formatDateTime(d.verified_at || d.created_at)}
                        {d.razorpay_payment_id ? ` · Razorpay ID: ${d.razorpay_payment_id}` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                        BOOKING_STATUS_STYLES[d.payment_status] || ''
                      }`}
                    >
                      {d.payment_status}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl temple-card rounded-2xl p-7 space-y-5"
            >
              <h2 className="font-serif text-2xl font-bold text-[#2D1B10]">Devotee Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="temple-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                    Registered Mobile Number
                  </label>
                  <input
                    type="text"
                    disabled
                    value={profile?.phone || user?.phone || 'Not linked'}
                    className="temple-input bg-[#FFF9ED] opacity-75 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Optional email"
                    className="temple-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">Gotra</label>
                  <input
                    type="text"
                    value={gotra}
                    onChange={(e) => setGotra(e.target.value)}
                    placeholder="Optional for Sankalpam"
                    className="temple-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                    Nakshatra
                  </label>
                  <input
                    type="text"
                    value={nakshatra}
                    onChange={(e) => setNakshatra(e.target.value)}
                    placeholder="Optional birth star"
                    className="temple-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                    City / Address
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Optional address"
                    className="temple-input"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="btn-primary-gold rounded-xl px-6 py-3 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>Save Profile</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
