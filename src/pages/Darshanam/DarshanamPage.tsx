import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  ShieldCheck,
  Info,
  Loader2,
  Sparkles,
  Printer,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHero from '@/components/common/PageHero';
import SectionHeader from '@/components/common/SectionHeader';
import MobilePaymentCard from '@/components/common/MobilePaymentCard';
import { CardSkeletonGrid, EmptyState } from '@/components/common/LoadingState';
import { useAuth } from '@/context/AuthContext';
import { useTemple } from '@/context/TempleContext';
import {
  checkDarshanamAvailability,
  createDarshanamBooking,
  fetchActiveDarshanam,
} from '@/services/templeService';
import { submitBookingUpiUtr } from '@/services/paymentService';
import type { DarshanamBooking, DarshanamCategory } from '@/types/database';
import {
  formatDate,
  formatINR,
  getTodayISO,
  normalizeIndianPhone,
  resolveAssetUrl,
} from '@/utils/formatters';

const DEFAULT_SLOTS = [
  'Morning Slot 1 (07:00 AM – 09:00 AM)',
  'Morning Slot 2 (09:00 AM – 12:00 PM)',
  'Evening Slot 1 (04:30 PM – 06:30 PM)',
  'Evening Slot 2 (06:30 PM – 08:30 PM)',
];

export default function DarshanamPage() {
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { settings } = useTemple();

  const [categories, setCategories] = useState<DarshanamCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayISO());
  const [preferredSlot, setPreferredSlot] = useState(DEFAULT_SLOTS[0]);
  const [devoteeName, setDevoteeName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [devoteeCount, setDevoteeCount] = useState(1);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [availability, setAvailability] = useState<{
    available: boolean;
    remaining: number;
    daily_limit: number;
  } | null>(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [postUtr, setPostUtr] = useState('');
  const [savingUtr, setSavingUtr] = useState(false);
  const [confirmed, setConfirmed] = useState<DarshanamBooking | null>(null);

  const payNumber = settings?.payment_mobile_number || '8790258615';

  useEffect(() => {
    fetchActiveDarshanam()
      .then((data) => {
        setCategories(data);
        const paramSlug = searchParams.get('category');
        const matched = data.find((c) => c.slug === paramSlug) ?? data[0];
        if (matched) setSelectedId(matched.id);
      })
      .catch(() => toast.error('Unable to load Darshanam categories.'))
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name && !devoteeName) setDevoteeName(profile.full_name);
      if (profile.phone && !mobileNumber) setMobileNumber(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!selectedId || !preferredDate) {
      setAvailability(null);
      return;
    }
    let active = true;
    setCheckingAvail(true);
    checkDarshanamAvailability(selectedId, preferredDate)
      .then((res) => {
        if (active) setAvailability(res);
      })
      .catch(() => {
        if (active) setAvailability(null);
      })
      .finally(() => {
        if (active) setCheckingAvail(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, preferredDate]);

  const selectedCategory = categories.find((c) => c.id === selectedId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) {
      toast.error('Please select a Darshanam category.');
      return;
    }
    const normalizedPhone = normalizeIndianPhone(mobileNumber);
    if (!normalizedPhone) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (availability && availability.remaining < devoteeCount) {
      toast.error(`Only ${availability.remaining} slots remaining for this date.`);
      return;
    }

    setSubmitting(true);
    setPostUtr('');
    try {
      const booking = await createDarshanamBooking({
        darshanam_id: selectedId,
        devotee_name: devoteeName,
        mobile_number: normalizedPhone,
        preferred_date: preferredDate,
        preferred_slot: preferredSlot,
        devotee_count: devoteeCount,
        additional_info: additionalInfo,
        user_id: user?.id ?? null,
      });
      setConfirmed(booking);
      toast.success('Darshanam slot booked successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to book Darshanam slot.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAttachUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed || postUtr.trim().length < 6) {
      toast.error('Please enter a valid 12-digit UTR / UPI Transaction ID.');
      return;
    }
    setSavingUtr(true);
    try {
      await submitBookingUpiUtr({
        booking_type: 'darshanam',
        booking_id: confirmed.id,
        booking_reference: confirmed.booking_reference,
        payment_utr: postUtr.trim(),
      });
      setConfirmed({ ...confirmed, payment_status: 'pending', payment_utr: postUtr.trim() });
      setPostUtr('');
      toast.success('UPI payment reference submitted for temple verification!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to save UPI reference.');
    } finally {
      setSavingUtr(false);
    }
  };

  return (
    <div>
      <PageHero
        eyebrow="Sacred Visit"
        title="Darshanam & Timings"
        description="View officially offered Darshanam categories, timings, and contribution guidelines. Only categories approved and enabled by the temple administration are displayed."
        backgroundImage="/images/temple-darshanam.jpg"
      />

      {/* Darshanam Categories */}
      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Official Categories"
            title="Available Darshanam Options"
            subtitle="Daily capacities, timings, and contributions are managed live from the Temple Admin Portal."
          />

          {loading ? (
            <CardSkeletonGrid count={2} />
          ) : categories.length === 0 ? (
            <EmptyState
              title="No Darshanam Categories Available"
              description="Online Darshanam booking categories are currently paused by the temple office."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {categories.map((cat) => {
                const isSelected = cat.id === selectedId;
                return (
                  <div
                    key={cat.id}
                    className={`temple-card rounded-2xl overflow-hidden flex flex-col ${
                      isSelected ? 'ring-2 ring-[#D5A34B]' : ''
                    }`}
                  >
                    <div className="relative h-48 bg-[#2D1B10]">
                      <img
                        src={resolveAssetUrl(cat.image_url, '/images/temple-darshanam.jpg')}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute top-3 right-3 rounded-full bg-[#2D1B10]/90 border border-[#D5A34B]/55 px-3.5 py-1 text-xs font-semibold text-[#D5A34B]">
                        {formatINR(Number(cat.contribution_amount))}
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">{cat.name}</h3>
                      <p className="mt-2.5 text-sm text-[#49301D]/80 leading-relaxed flex-1">
                        {cat.description}
                      </p>

                      <div className="mt-4 pt-4 border-t border-[#D5A34B]/20 space-y-2 text-xs text-[#49301D]/85">
                        <div className="flex items-start gap-2">
                          <Clock className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>{cat.timings}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Users className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>Daily Online Quota: {cat.daily_limit} devotees</span>
                        </div>
                      </div>

                      {cat.booking_instructions && (
                        <div className="mt-4 rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-3 text-xs text-[#49301D]/80 flex items-start gap-2">
                          <Info className="h-4 w-4 text-[#B88945] shrink-0 mt-0.5" />
                          <span>{cat.booking_instructions}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(cat.id);
                          setConfirmed(null);
                          document
                            .getElementById('darshanam-form')
                            ?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="mt-5 btn-primary-gold rounded-xl px-5 py-2.5 text-sm cursor-pointer"
                      >
                        Select for Booking
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Darshanam Booking Form */}
      <section
        id="darshanam-form"
        className="py-16 sm:py-20 bg-[#F6ECD7]/65 border-t border-[#D5A34B]/25"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Reserve Your Slot"
            title="Darshanam Booking Form"
            subtitle="Select your category, preferred date, and time slot to receive your booking reference."
          />

          {confirmed ? (
            <div className="rounded-2xl bg-white border-2 border-[#D5A34B] p-8 shadow-xl text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-5 font-serif text-3xl font-bold text-[#2D1B10]">
                Darshanam Slot Reserved
              </h3>
              <p className="mt-2 text-sm text-[#49301D]/80">
                Present this booking reference at the temple Darshanam entry desk.
              </p>

              <div className="mt-6 inline-block rounded-xl bg-[#2D1B10] px-6 py-3 text-lg font-mono font-bold tracking-wider text-[#D5A34B]">
                {confirmed.booking_reference}
              </div>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left bg-[#FFF9ED] rounded-xl p-5 border border-[#D5A34B]/25 text-sm">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">Category</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmed.category_name_snapshot}
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">Devotee</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmed.devotee_name} ({confirmed.mobile_number})
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">
                    Date & Time Slot
                  </span>
                  <div className="font-semibold text-[#2D1B10]">
                    {formatDate(confirmed.preferred_date)} · {confirmed.preferred_slot}
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">
                    Devotees & Contribution
                  </span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmed.devotee_count} devotee(s) ·{' '}
                    {formatINR(Number(confirmed.amount_snapshot))}
                  </div>
                </div>
                {confirmed.payment_utr && (
                  <div className="sm:col-span-2">
                    <span className="text-xs uppercase tracking-wider text-[#B88945]">
                      Submitted UPI UTR Reference
                    </span>
                    <div className="font-mono text-xs font-semibold text-emerald-800">
                      {confirmed.payment_utr} (Pending Verification)
                    </div>
                  </div>
                )}
              </div>

              {Number(confirmed.amount_snapshot) > 0 && !confirmed.payment_utr && (
                <div className="mt-6 text-left space-y-4 no-print">
                  <MobilePaymentCard amount={Number(confirmed.amount_snapshot)} compact />
                  <form onSubmit={handleAttachUtr} className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={postUtr}
                      onChange={(e) => setPostUtr(e.target.value)}
                      placeholder={`Paid to ${payNumber}? Enter UTR / Transaction ID (optional)`}
                      className="temple-input font-mono flex-1"
                    />
                    <button
                      type="submit"
                      disabled={savingUtr}
                      className="btn-primary-gold rounded-xl px-5 py-2.5 text-sm shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {savingUtr ? 'Saving...' : 'Submit UTR'}
                    </button>
                  </form>
                </div>
              )}

              <div className="mt-7 flex flex-wrap justify-center gap-3 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-primary-gold rounded-xl px-6 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print Confirmation
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="btn-outline-gold rounded-xl px-6 py-2.5 text-sm cursor-pointer"
                >
                  Book Another Slot
                </button>
                {user ? (
                  <Link
                    to="/dashboard"
                    className="btn-primary-brown rounded-xl px-6 py-2.5 text-sm"
                  >
                    View in My Dashboard
                  </Link>
                ) : (
                  <Link to="/login" className="btn-primary-brown rounded-xl px-6 py-2.5 text-sm">
                    Login to View History
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-white border border-[#D5A34B]/30 p-6 sm:p-9 shadow-lg space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="dar-cat"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Darshanam Category *
                  </label>
                  <select
                    id="dar-cat"
                    value={selectedId}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="temple-input"
                    required
                  >
                    <option value="">-- Select Darshanam Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} — {formatINR(Number(c.contribution_amount))}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="dar-date"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    <Calendar className="h-3.5 w-3.5 inline mr-1 text-[#B88945]" />
                    Preferred Date *
                  </label>
                  <input
                    id="dar-date"
                    type="date"
                    required
                    min={getTodayISO()}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dar-slot"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    <Clock className="h-3.5 w-3.5 inline mr-1 text-[#B88945]" />
                    Preferred Time Slot *
                  </label>
                  <select
                    id="dar-slot"
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                    className="temple-input"
                    required
                  >
                    {DEFAULT_SLOTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedCategory && (
                  <div className="sm:col-span-2 rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/30 px-4 py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2 text-[#49301D]">
                      <ShieldCheck className="h-4 w-4 text-[#B88945]" />
                      <span>
                        Live Availability for <strong>{formatDate(preferredDate)}</strong>:
                      </span>
                    </div>
                    <div className="font-semibold">
                      {checkingAvail ? (
                        <span className="text-[#49301D]/60">Checking...</span>
                      ) : availability ? (
                        <span
                          className={
                            availability.remaining > 0 ? 'text-emerald-700' : 'text-red-700'
                          }
                        >
                          {availability.remaining} / {availability.daily_limit} slots available
                        </span>
                      ) : (
                        <span className="text-[#49301D]/60">
                          Up to {selectedCategory.daily_limit} daily
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="dar-name"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Devotee Full Name *
                  </label>
                  <input
                    id="dar-name"
                    type="text"
                    required
                    value={devoteeName}
                    onChange={(e) => setDevoteeName(e.target.value)}
                    placeholder="Enter primary devotee name"
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dar-mobile"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Mobile Number (+91) *
                  </label>
                  <input
                    id="dar-mobile"
                    type="tel"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="10-digit Indian mobile number"
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dar-count"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Number of Devotees *
                  </label>
                  <input
                    id="dar-count"
                    type="number"
                    required
                    min={1}
                    max={20}
                    value={devoteeCount}
                    onChange={(e) => setDevoteeCount(Math.max(1, Number(e.target.value) || 1))}
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dar-notes"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Additional Notes (Optional)
                  </label>
                  <input
                    id="dar-notes"
                    type="text"
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    placeholder="Elder assistance, wheelchair request, etc."
                    className="temple-input"
                  />
                </div>
              </div>

              {selectedCategory && (
                <div className="rounded-xl bg-[#2D1B10] text-[#FFF9ED] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-sm">
                    {selectedCategory.name} × {devoteeCount} devotee(s)
                  </div>
                  <div className="font-serif text-lg font-bold text-[#D5A34B]">
                    Total: {formatINR(Number(selectedCategory.contribution_amount) * devoteeCount)}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || !selectedId}
                  className="btn-primary-gold w-full sm:w-auto rounded-xl px-8 py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Reserving Slot...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Confirm Darshanam Booking</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
