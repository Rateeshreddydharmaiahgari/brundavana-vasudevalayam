import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Flame,
  Clock,
  CheckCircle2,
  Info,
  X,
  Calendar,
  Users,
  Sparkles,
  Loader2,
  Smartphone,
  ShieldCheck,
  Printer,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHero from '@/components/common/PageHero';
import SectionHeader from '@/components/common/SectionHeader';
import MobilePaymentCard from '@/components/common/MobilePaymentCard';
import { CardSkeletonGrid, EmptyState } from '@/components/common/LoadingState';
import { useAuth } from '@/context/AuthContext';
import { useTemple } from '@/context/TempleContext';
import { createSevaBooking, fetchActiveSevas } from '@/services/templeService';
import { submitBookingUpiUtr } from '@/services/paymentService';
import type { SevaBooking, SevaService } from '@/types/database';
import {
  formatDate,
  formatINR,
  getTodayISO,
  normalizeIndianPhone,
  resolveAssetUrl,
} from '@/utils/formatters';

export default function SevaPage() {
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { settings } = useTemple();

  const [sevas, setSevas] = useState<SevaService[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailSeva, setDetailSeva] = useState<SevaService | null>(null);
  const [selectedSevaId, setSelectedSevaId] = useState('');

  // Booking form state
  const [devoteeName, setDevoteeName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayISO());
  const [participants, setParticipants] = useState(1);
  const [gotra, setGotra] = useState('');
  const [nakshatra, setNakshatra] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [paymentChoice, setPaymentChoice] = useState<'mobile_upi' | 'temple'>('mobile_upi');
  const [paymentUtr, setPaymentUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savingUtr, setSavingUtr] = useState(false);
  const [postBookingUtr, setPostBookingUtr] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<SevaBooking | null>(null);

  const payNumber = settings?.payment_mobile_number || '8790258615';

  useEffect(() => {
    fetchActiveSevas()
      .then((data) => {
        setSevas(data);
        const paramSlug = searchParams.get('select');
        const matched = data.find((s) => s.slug === paramSlug) ?? data[0];
        if (matched) setSelectedSevaId(matched.id);
      })
      .catch((err) => {
        console.error(err);
        toast.error('Failed to load Seva services.');
      })
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    if (profile) {
      if (profile.full_name && !devoteeName) setDevoteeName(profile.full_name);
      if (profile.phone && !mobileNumber) setMobileNumber(profile.phone);
      if (profile.gotra && !gotra) setGotra(profile.gotra);
      if (profile.nakshatra && !nakshatra) setNakshatra(profile.nakshatra);
    }
  }, [profile]);

  const selectedSeva = sevas.find((s) => s.id === selectedSevaId) ?? null;
  const estimatedTotal = selectedSeva ? Number(selectedSeva.contribution_amount) * participants : 0;

  const scrollToForm = (sevaId: string) => {
    setSelectedSevaId(sevaId);
    setConfirmedBooking(null);
    setPaymentUtr('');
    setPostBookingUtr('');
    const el = document.getElementById('seva-booking-form');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSevaId) {
      toast.error('Please select a Seva service.');
      return;
    }
    if (devoteeName.trim().length < 2) {
      toast.error('Please enter the devotee name.');
      return;
    }
    const normalizedPhone = normalizeIndianPhone(mobileNumber);
    if (!normalizedPhone) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (paymentChoice === 'mobile_upi' && estimatedTotal > 0 && paymentUtr.trim().length < 6) {
      toast.error(
        `Please pay via PhonePe / Google Pay / Paytm to ${payNumber} and enter your UTR Reference ID (or select Pay at Temple).`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createSevaBooking({
        seva_id: selectedSevaId,
        devotee_name: devoteeName,
        mobile_number: normalizedPhone,
        preferred_date: preferredDate,
        participants,
        gotra,
        nakshatra,
        additional_info: additionalInfo,
        user_id: user?.id ?? null,
      });

      let finalBooking = created;
      if (paymentChoice === 'mobile_upi' && paymentUtr.trim().length >= 6) {
        await submitBookingUpiUtr({
          booking_type: 'seva',
          booking_id: created.id,
          booking_reference: created.booking_reference,
          payment_utr: paymentUtr.trim(),
        });
        finalBooking = {
          ...created,
          payment_status: 'pending',
          payment_utr: paymentUtr.trim(),
        };
      }

      setConfirmedBooking(finalBooking);
      setPaymentUtr('');
      toast.success('Seva booking submitted successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to submit Seva booking.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAttachPostUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedBooking || postBookingUtr.trim().length < 6) {
      toast.error('Please enter a valid UTR / UPI Transaction ID.');
      return;
    }
    setSavingUtr(true);
    try {
      await submitBookingUpiUtr({
        booking_type: 'seva',
        booking_id: confirmedBooking.id,
        booking_reference: confirmedBooking.booking_reference,
        payment_utr: postBookingUtr.trim(),
      });
      setConfirmedBooking({
        ...confirmedBooking,
        payment_status: 'pending',
        payment_utr: postBookingUtr.trim(),
      });
      setPostBookingUtr('');
      toast.success('UPI reference recorded for temple verification!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to save UPI reference.');
    } finally {
      setSavingUtr(false);
    }
  };

  return (
    <div>
      <PageHero
        eyebrow="Sacred Worship"
        title="Seva & Pooja Offerings"
        description={`Book sacred Sevas and family Poojas in the name of your loved ones. Pay directly via mobile number ${payNumber} (PhonePe / Google Pay / Paytm) or at the temple counter.`}
        backgroundImage="/images/seva-pooja.jpg"
      />

      {/* Seva Services Grid */}
      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Available Services"
            title="Select a Sacred Seva"
            subtitle="View details for any Seva or select one directly to reserve your preferred date."
          />

          {loading ? (
            <CardSkeletonGrid count={5} />
          ) : sevas.length === 0 ? (
            <EmptyState
              title="No Seva Services Published"
              description="Temple administrators have not published any active Seva offerings yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {sevas.map((seva) => (
                <article
                  key={seva.id}
                  className="temple-card rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="relative h-52 bg-[#2D1B10] overflow-hidden">
                    <img
                      src={resolveAssetUrl(seva.image_url, '/images/seva-pooja.jpg')}
                      alt={seva.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 rounded-full bg-[#2D1B10]/90 border border-[#D5A34B]/55 px-3.5 py-1 text-sm font-semibold text-[#D5A34B]">
                      {formatINR(Number(seva.contribution_amount))}
                    </div>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">{seva.name}</h3>
                    <p className="mt-2.5 text-sm text-[#49301D]/80 leading-relaxed flex-1">
                      {seva.short_description}
                    </p>
                    {seva.timings && (
                      <div className="mt-4 pt-3 border-t border-[#D5A34B]/20 flex items-center gap-2 text-xs text-[#B88945] font-medium">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{seva.timings}</span>
                      </div>
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDetailSeva(seva)}
                        className="btn-outline-gold rounded-xl px-4 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Info className="h-4 w-4" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollToForm(seva.id)}
                        className="btn-primary-gold rounded-xl px-4 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Flame className="h-4 w-4" />
                        <span>Book Now</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Seva Booking Form */}
      <section
        id="seva-booking-form"
        className="py-16 sm:py-20 bg-[#F6ECD7]/65 border-t border-[#D5A34B]/25"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Online Reservation"
            title="Book Your Seva & Sankalpam"
            subtitle="Complete the form below to submit your booking request. A unique booking reference will be generated immediately."
          />

          {confirmedBooking ? (
            <div className="rounded-2xl bg-white border-2 border-[#D5A34B] p-8 shadow-xl text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h3 className="mt-5 font-serif text-3xl font-bold text-[#2D1B10]">
                Seva Booking Submitted
              </h3>
              <p className="mt-2 text-sm text-[#49301D]/80">
                Please save your official booking reference for temple counter confirmation.
              </p>

              <div className="mt-6 inline-block rounded-xl bg-[#2D1B10] px-6 py-3 text-lg font-mono font-bold tracking-wider text-[#D5A34B]">
                {confirmedBooking.booking_reference}
              </div>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left bg-[#FFF9ED] rounded-xl p-5 border border-[#D5A34B]/25 text-sm">
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">Seva</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmedBooking.seva_name_snapshot}
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">Devotee</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmedBooking.devotee_name} ({confirmedBooking.mobile_number})
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">
                    Preferred Date
                  </span>
                  <div className="font-semibold text-[#2D1B10]">
                    {formatDate(confirmedBooking.preferred_date)}
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">
                    Participants & Contribution
                  </span>
                  <div className="font-semibold text-[#2D1B10]">
                    {confirmedBooking.participants} devotee(s) ·{' '}
                    {formatINR(Number(confirmedBooking.amount_snapshot))}
                  </div>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-[#B88945]">
                    Payment Status
                  </span>
                  <div className="font-semibold text-[#2D1B10] uppercase">
                    {confirmedBooking.payment_utr
                      ? 'UPI Reference Submitted (Pending Verification)'
                      : 'Pay at Temple Counter'}
                  </div>
                </div>
                {confirmedBooking.payment_utr && (
                  <div>
                    <span className="text-xs uppercase tracking-wider text-[#B88945]">
                      UPI UTR Reference
                    </span>
                    <div className="font-mono text-xs font-semibold text-emerald-800">
                      {confirmedBooking.payment_utr}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional post-booking payment via 8790258615 if booked as pay_at_temple */}
              {!confirmedBooking.payment_utr && Number(confirmedBooking.amount_snapshot) > 0 && (
                <div className="mt-6 text-left space-y-4 no-print">
                  <MobilePaymentCard amount={Number(confirmedBooking.amount_snapshot)} compact />
                  <form
                    onSubmit={handleAttachPostUtr}
                    className="flex flex-col sm:flex-row gap-2.5"
                  >
                    <input
                      type="text"
                      value={postBookingUtr}
                      onChange={(e) => setPostBookingUtr(e.target.value)}
                      placeholder={`Already paid to ${payNumber}? Enter UTR / Transaction ID`}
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
                  onClick={() => setConfirmedBooking(null)}
                  className="btn-outline-gold rounded-xl px-6 py-2.5 text-sm cursor-pointer"
                >
                  Book Another Seva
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
                    Login with OTP to Track Bookings
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleBookingSubmit}
              className="rounded-2xl bg-white border border-[#D5A34B]/30 p-6 sm:p-9 shadow-lg space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="seva-select"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Selected Seva *
                  </label>
                  <select
                    id="seva-select"
                    value={selectedSevaId}
                    onChange={(e) => setSelectedSevaId(e.target.value)}
                    className="temple-input"
                    required
                  >
                    <option value="">-- Choose a Seva Service --</option>
                    {sevas.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {formatINR(Number(s.contribution_amount))}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="seva-name"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Devotee Full Name *
                  </label>
                  <input
                    id="seva-name"
                    type="text"
                    required
                    value={devoteeName}
                    onChange={(e) => setDevoteeName(e.target.value)}
                    placeholder="Enter devotee's full name"
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="seva-mobile"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Mobile Number (+91) *
                  </label>
                  <input
                    id="seva-mobile"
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
                    htmlFor="seva-date"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    <Calendar className="h-3.5 w-3.5 inline mr-1 text-[#B88945]" />
                    Preferred Date *
                  </label>
                  <input
                    id="seva-date"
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
                    htmlFor="seva-participants"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    <Users className="h-3.5 w-3.5 inline mr-1 text-[#B88945]" />
                    Number of Participants *
                  </label>
                  <input
                    id="seva-participants"
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={participants}
                    onChange={(e) => setParticipants(Math.max(1, Number(e.target.value) || 1))}
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="seva-gotra"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Gotra (Optional)
                  </label>
                  <input
                    id="seva-gotra"
                    type="text"
                    value={gotra}
                    onChange={(e) => setGotra(e.target.value)}
                    placeholder="For Sankalpam recitation"
                    className="temple-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="seva-nakshatra"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Nakshatra / Star (Optional)
                  </label>
                  <input
                    id="seva-nakshatra"
                    type="text"
                    value={nakshatra}
                    onChange={(e) => setNakshatra(e.target.value)}
                    placeholder="Optional birth star"
                    className="temple-input"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="seva-notes"
                    className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                  >
                    Additional Information / Family Members
                  </label>
                  <textarea
                    id="seva-notes"
                    rows={3}
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    placeholder="Mention family member names for Sankalpam or any special requests..."
                    className="temple-input"
                  />
                </div>
              </div>

              {selectedSeva && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-sm text-[#49301D]">
                      <span className="font-semibold">{selectedSeva.name}</span> × {participants}{' '}
                      participant(s)
                    </div>
                    <div className="font-serif text-xl font-bold text-[#2D1B10]">
                      Total Contribution: {formatINR(estimatedTotal)}
                    </div>
                  </div>

                  {estimatedTotal > 0 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setPaymentChoice('mobile_upi')}
                          className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                            paymentChoice === 'mobile_upi'
                              ? 'bg-[#49301D] text-[#FFF9ED] border-[#D5A34B] shadow'
                              : 'bg-white text-[#2D1B10] border-[#D5A34B]/35 hover:border-[#D5A34B]'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold text-sm">
                            <Smartphone className="h-4 w-4 text-[#D5A34B]" />
                            <span>Pay via Mobile ({payNumber})</span>
                          </div>
                          <p
                            className={`mt-1 text-xs ${
                              paymentChoice === 'mobile_upi'
                                ? 'text-[#FFF9ED]/80'
                                : 'text-[#49301D]/70'
                            }`}
                          >
                            Transfer via PhonePe, Google Pay, or Paytm and enter your UTR number.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentChoice('temple')}
                          className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                            paymentChoice === 'temple'
                              ? 'bg-[#49301D] text-[#FFF9ED] border-[#D5A34B] shadow'
                              : 'bg-white text-[#2D1B10] border-[#D5A34B]/35 hover:border-[#D5A34B]'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-semibold text-sm">
                            <ShieldCheck className="h-4 w-4 text-[#D5A34B]" />
                            <span>Reserve & Pay at Temple</span>
                          </div>
                          <p
                            className={`mt-1 text-xs ${
                              paymentChoice === 'temple'
                                ? 'text-[#FFF9ED]/80'
                                : 'text-[#49301D]/70'
                            }`}
                          >
                            Receive your booking reference now and pay at the temple counter.
                          </p>
                        </button>
                      </div>

                      {paymentChoice === 'mobile_upi' && (
                        <div className="space-y-3">
                          <MobilePaymentCard amount={estimatedTotal} compact />
                          <div>
                            <label
                              htmlFor="seva-utr"
                              className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                            >
                              UPI Transaction ID / 12-Digit UTR Number *
                            </label>
                            <input
                              id="seva-utr"
                              type="text"
                              required={paymentChoice === 'mobile_upi'}
                              value={paymentUtr}
                              onChange={(e) => setPaymentUtr(e.target.value)}
                              placeholder={`Enter UTR / Transaction ID after paying ${formatINR(estimatedTotal)} to ${payNumber}`}
                              className="temple-input font-mono"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                <p className="text-xs text-[#49301D]/70">
                  Contribution amount is verified directly from the temple database upon submission.
                </p>
                <button
                  type="submit"
                  disabled={submitting || !selectedSevaId}
                  className="btn-primary-gold w-full sm:w-auto rounded-xl px-8 py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting Booking...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Confirm Seva Booking</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Seva Details Modal */}
      {detailSeva && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="seva-detail-title"
        >
          <div className="relative max-w-xl w-full rounded-2xl bg-[#FFF9ED] border border-[#D5A34B]/40 overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setDetailSeva(null)}
              aria-label="Close modal"
              className="absolute top-3 right-3 z-10 rounded-full bg-[#2D1B10]/80 p-2 text-[#FFF9ED] hover:bg-[#2D1B10] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={resolveAssetUrl(detailSeva.image_url, '/images/seva-pooja.jpg')}
              alt={detailSeva.name}
              className="h-52 w-full object-cover"
            />
            <div className="p-6 sm:p-7 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h3
                  id="seva-detail-title"
                  className="font-serif text-2xl sm:text-3xl font-bold text-[#2D1B10]"
                >
                  {detailSeva.name}
                </h3>
                <span className="shrink-0 rounded-full bg-[#49301D] px-4 py-1 text-sm font-semibold text-[#D5A34B]">
                  {formatINR(Number(detailSeva.contribution_amount))}
                </span>
              </div>
              <p className="text-sm text-[#49301D]/85 leading-relaxed">
                {detailSeva.full_description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                {detailSeva.duration && (
                  <div className="rounded-xl bg-white p-3 border border-[#D5A34B]/20">
                    <div className="uppercase tracking-wider text-[#B88945]">Duration</div>
                    <div className="mt-1 font-medium text-[#2D1B10]">{detailSeva.duration}</div>
                  </div>
                )}
                {detailSeva.timings && (
                  <div className="rounded-xl bg-white p-3 border border-[#D5A34B]/20">
                    <div className="uppercase tracking-wider text-[#B88945]">Timings</div>
                    <div className="mt-1 font-medium text-[#2D1B10]">{detailSeva.timings}</div>
                  </div>
                )}
                {detailSeva.prasadam_details && (
                  <div className="sm:col-span-2 rounded-xl bg-white p-3 border border-[#D5A34B]/20">
                    <div className="uppercase tracking-wider text-[#B88945]">Prasadam</div>
                    <div className="mt-1 font-medium text-[#2D1B10]">
                      {detailSeva.prasadam_details}
                    </div>
                  </div>
                )}
              </div>
              <div className="pt-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDetailSeva(null)}
                  className="btn-outline-gold rounded-xl px-5 py-2.5 text-sm cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = detailSeva.id;
                    setDetailSeva(null);
                    scrollToForm(id);
                  }}
                  className="btn-primary-gold rounded-xl px-6 py-2.5 text-sm cursor-pointer"
                >
                  Book This Seva
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
