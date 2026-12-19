import { useEffect, useState } from 'react';
import {
  Heart,
  ShieldCheck,
  Printer,
  CheckCircle2,
  Loader2,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHero from '@/components/common/PageHero';
import MobilePaymentCard from '@/components/common/MobilePaymentCard';
import { useAuth } from '@/context/AuthContext';
import { useTemple } from '@/context/TempleContext';
import { submitMobileUpiDonation } from '@/services/paymentService';
import type { Donation, DonationCategory } from '@/types/database';
import { formatDateTime, formatINRStrict, normalizeIndianPhone } from '@/utils/formatters';

const DONATION_CATEGORIES: Array<{
  id: DonationCategory;
  title: string;
  description: string;
}> = [
  {
    id: 'General Donation',
    title: 'General Donation',
    description: 'Supports daily temple rituals, lamp oil, flowers, and sanctum maintenance.',
  },
  {
    id: 'Temple Development',
    title: 'Temple Development',
    description: 'Contributes to temple infrastructure, mandapam upkeep, and devotee amenities.',
  },
  {
    id: 'Annadanam',
    title: 'Annadanam',
    description: 'Sponsors sanctified meals served to pilgrims and visiting devotees.',
  },
  {
    id: 'Festival Donations',
    title: 'Festival Donations',
    description: 'Supports grand annual Utsavams, floral decorations, and Vedic chanting.',
  },
  {
    id: 'Custom Donation',
    title: 'Custom Donation Amount',
    description: 'Offer any custom devotional contribution of your choice.',
  },
];

const PRESET_AMOUNTS = [101, 501, 1116, 2501, 5001, 11116];

export default function DonatePage() {
  const { profile } = useAuth();
  const { settings } = useTemple();

  const [category, setCategory] = useState<DonationCategory>('General Donation');
  const [amount, setAmount] = useState<number>(501);
  const [customAmount, setCustomAmount] = useState<string>('501');
  const [devoteeName, setDevoteeName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [paymentUtr, setPaymentUtr] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedDonation, setSubmittedDonation] = useState<Donation | null>(null);

  const payNumber = settings?.payment_mobile_number || '8790258615';

  useEffect(() => {
    if (profile) {
      if (profile.full_name && !devoteeName) setDevoteeName(profile.full_name);
      if (profile.phone && !mobileNumber) setMobileNumber(profile.phone);
      if (profile.email && !email) setEmail(profile.email);
    }
  }, [profile]);

  const handleSelectPreset = (val: number) => {
    setAmount(val);
    setCustomAmount(String(val));
  };

  const handleDonateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (devoteeName.trim().length < 2) {
      toast.error('Please enter your full name.');
      return;
    }
    const normalizedPhone = normalizeIndianPhone(mobileNumber);
    if (!normalizedPhone) {
      toast.error('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    const numericAmount = Number(customAmount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1) {
      toast.error('Please enter a valid donation amount (minimum ₹1).');
      return;
    }
    if (paymentUtr.trim().length < 6) {
      toast.error(
        `Please pay via PhonePe / Google Pay / Paytm to ${payNumber} first and enter your UTR / Transaction Reference ID.`,
      );
      return;
    }

    setSubmitting(true);
    try {
      const donation = await submitMobileUpiDonation({
        devotee_name: devoteeName.trim(),
        mobile_number: normalizedPhone,
        email: email.trim() || undefined,
        category,
        amount: numericAmount,
        payment_utr: paymentUtr.trim(),
        notes: notes.trim() || undefined,
      });
      setSubmittedDonation(donation);
      setPaymentUtr('');
      toast.success('Donation submitted! Pending verification by the temple office.');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to record donation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHero
        eyebrow="Sacred Contributions"
        title="Temple Donations"
        description={`Contribute directly via mobile number ${payNumber} (PhonePe, Google Pay, Paytm, or any UPI app) and submit your transaction reference for official temple verification.`}
        backgroundImage="/images/seva-annadanam.jpg"
      />

      <section className="py-16 bg-[#FFF9ED]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {submittedDonation ? (
            /* Donation Submission Acknowledgment */
            <div className="max-w-2xl mx-auto rounded-2xl bg-white border-2 border-[#D5A34B] p-8 sm:p-10 shadow-xl">
              <div className="text-center border-b border-[#D5A34B]/30 pb-6">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div className="mt-3 text-xs uppercase tracking-[0.25em] text-[#B88945] font-semibold">
                  Donation Recorded — Pending Temple Verification
                </div>
                <h2 className="mt-1 font-serif text-3xl font-bold text-[#2D1B10]">
                  {settings?.temple_name || 'BRUNDAVANA VASUDEVALAYAM'}
                </h2>
                <p className="mt-1 text-xs text-[#49301D]/70">
                  Paid via Mobile Number +91 {payNumber}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-[#FFF9ED] p-4 border border-[#D5A34B]/20">
                  <div className="text-xs text-[#B88945] uppercase">Temple Reference</div>
                  <div className="mt-1 font-mono font-bold text-[#2D1B10]">
                    {submittedDonation.transaction_reference}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FFF9ED] p-4 border border-[#D5A34B]/20">
                  <div className="text-xs text-[#B88945] uppercase">UTR / UPI Transaction ID</div>
                  <div className="mt-1 font-mono font-semibold text-[#2D1B10]">
                    {submittedDonation.payment_utr}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Devotee Name</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {submittedDonation.devotee_name}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Mobile Number</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {submittedDonation.mobile_number}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Category</span>
                  <div className="font-semibold text-[#2D1B10]">{submittedDonation.category}</div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Submitted On</span>
                  <div className="font-semibold text-[#2D1B10]">
                    {formatDateTime(submittedDonation.created_at)}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Verification Status</span>
                  <div className="inline-flex mt-0.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 text-xs font-semibold text-amber-900">
                    Pending Office Verification
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#B88945] uppercase">Contribution Amount</span>
                  <div className="font-serif text-2xl font-bold text-[#2D1B10]">
                    {formatINRStrict(Number(submittedDonation.amount))}
                  </div>
                </div>
              </div>

              <p className="mt-6 rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 text-xs text-[#49301D]/80 leading-relaxed">
                {settings?.tax_exemption_notice} Once the temple office matches your UTR reference
                against payments received on +91 {payNumber}, your donation status will update to{' '}
                <strong>Verified</strong> with an official receipt number.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-primary-gold rounded-xl px-6 py-2.5 text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print / Save Acknowledgment
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedDonation(null)}
                  className="btn-outline-gold rounded-xl px-6 py-2.5 text-sm cursor-pointer"
                >
                  Make Another Offering
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Column: Category Selection */}
              <div className="lg:col-span-5 space-y-5">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2D1B10]">
                  Choose Contribution Purpose
                </h2>
                <p className="text-sm text-[#49301D]/80 leading-relaxed">
                  {settings?.donation_note}
                </p>

                <div className="space-y-3">
                  {DONATION_CATEGORIES.map((item) => {
                    const active = category === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setCategory(item.id)}
                        className={`w-full text-left rounded-2xl p-4 border transition cursor-pointer ${
                          active
                            ? 'bg-[#49301D] text-[#FFF9ED] border-[#D5A34B] shadow-md'
                            : 'bg-white text-[#2D1B10] border-[#D5A34B]/30 hover:border-[#D5A34B]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-serif text-lg font-bold">{item.title}</span>
                          {active && <Sparkles className="h-4 w-4 text-[#D5A34B]" />}
                        </div>
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            active ? 'text-[#FFF9ED]/80' : 'text-[#49301D]/75'
                          }`}
                        >
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Transparency Notice */}
                <div className="rounded-2xl bg-[#FFF9ED] border border-[#D5A34B]/40 p-5 text-xs text-[#49301D]/85 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-[#2D1B10]">
                    <ShieldCheck className="h-4 w-4 text-[#B88945]" />
                    <span>Transparency & Verification</span>
                  </div>
                  <p>{settings?.tax_exemption_notice}</p>
                </div>
              </div>

              {/* Right Column: Mobile Payment Card + Donation Form */}
              <div className="lg:col-span-7 space-y-6">
                <MobilePaymentCard amount={Number(customAmount) || 0} />

                <form
                  onSubmit={handleDonateSubmit}
                  className="rounded-2xl bg-white border border-[#D5A34B]/30 p-6 sm:p-8 shadow-lg space-y-6"
                >
                  <div className="flex items-center justify-between border-b border-[#D5A34B]/20 pb-4">
                    <div>
                      <div className="text-xs uppercase tracking-[0.2em] text-[#B88945] font-semibold">
                        Step 2 — Submit Offering Details
                      </div>
                      <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">{category}</h3>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF9ED] border border-[#D5A34B]/40 px-3 py-1 text-xs font-medium text-[#49301D]">
                      <Smartphone className="h-3.5 w-3.5 text-[#B88945]" /> Pay to {payNumber}
                    </div>
                  </div>

                  {/* Quick Amount Pills */}
                  <div>
                    <label className="block text-sm font-medium text-[#2D1B10] mb-2">
                      Offering Amount (INR) *
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
                      {PRESET_AMOUNTS.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleSelectPreset(val)}
                          className={`rounded-xl py-2 text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                            amount === val && Number(customAmount) === val
                              ? 'bg-[#D5A34B] text-[#2D1B10] border-[#B88945]'
                              : 'bg-[#FFF9ED] text-[#49301D] border-[#D5A34B]/35 hover:border-[#D5A34B]'
                          }`}
                        >
                          ₹{val.toLocaleString('en-IN')}
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-[#49301D]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={1}
                        step="1"
                        required
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setAmount(Number(e.target.value) || 0);
                        }}
                        placeholder="Enter custom donation amount"
                        className="temple-input pl-8 font-semibold text-base"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="don-name"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        Devotee Full Name *
                      </label>
                      <input
                        id="don-name"
                        type="text"
                        required
                        value={devoteeName}
                        onChange={(e) => setDevoteeName(e.target.value)}
                        placeholder="Enter full name for receipt"
                        className="temple-input"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="don-mobile"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        Your Mobile Number (+91) *
                      </label>
                      <input
                        id="don-mobile"
                        type="tel"
                        required
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="temple-input"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="don-utr"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        UPI Transaction ID / 12-Digit UTR Number *
                      </label>
                      <input
                        id="don-utr"
                        type="text"
                        required
                        value={paymentUtr}
                        onChange={(e) => setPaymentUtr(e.target.value)}
                        placeholder={`Enter UTR / Ref ID after paying to ${payNumber}`}
                        className="temple-input font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="don-email"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        Email Address (Optional)
                      </label>
                      <input
                        id="don-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="For digital receipt reference"
                        className="temple-input"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="don-notes"
                        className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                      >
                        Sankalpam / Dedication Note (Optional)
                      </label>
                      <input
                        id="don-notes"
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Family name or occasion"
                        className="temple-input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary-gold w-full rounded-xl py-4 text-base inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Recording Your Offering...</span>
                      </>
                    ) : (
                      <>
                        <Heart className="h-5 w-5" />
                        <span>
                          Submit Offering ({formatINRStrict(Number(customAmount) || 0)})
                        </span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
