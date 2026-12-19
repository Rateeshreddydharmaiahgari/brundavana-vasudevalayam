import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Phone, ShieldCheck, ArrowRight, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import TempleLogo from '@/components/common/TempleLogo';
import { useAuth } from '@/context/AuthContext';
import { normalizeIndianPhone } from '@/utils/formatters';

export default function LoginPage() {
  const { user, sendPhoneOtp, verifyPhoneOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phoneInput, setPhoneInput] = useState('');
  const [e164Phone, setE164Phone] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const normalized = normalizeIndianPhone(phoneInput);
    if (!normalized) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number starting with 6-9.');
      return;
    }

    setSubmitting(true);
    const { error } = await sendPhoneOtp(normalized);
    setSubmitting(false);

    if (error) {
      setErrorMsg(
        error.toLowerCase().includes('sms') || error.toLowerCase().includes('provider')
          ? `${error}. Ensure Phone Auth & an SMS provider (e.g., Twilio/MSG91/Vonage) are enabled in Supabase Dashboard → Authentication → Providers → Phone.`
          : error,
      );
      return;
    }

    setE164Phone(normalized);
    setStep('otp');
    setCooldown(60);
    toast.success(`OTP sent to ${normalized}`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (otp.trim().length < 6) {
      setErrorMsg('Please enter the 6-digit verification code sent via SMS.');
      return;
    }

    setSubmitting(true);
    const { error } = await verifyPhoneOtp(e164Phone, otp);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    toast.success('Welcome to Brundavana Vasudevalayam!');
    navigate(from, { replace: true });
  };

  const handleResend = async () => {
    if (cooldown > 0 || !e164Phone) return;
    setErrorMsg(null);
    setSubmitting(true);
    const { error } = await sendPhoneOtp(e164Phone);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }
    setCooldown(60);
    toast.success(`New OTP sent to ${e164Phone}`);
  };

  return (
    <section className="min-h-[80vh] py-16 px-4 bg-[#FFF9ED] temple-pattern-bg flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#D5A34B]/35 shadow-xl overflow-hidden">
        <div className="bg-gradient-to-br from-[#49301D] to-[#2D1B10] px-7 py-7 text-center">
          <div className="flex justify-center">
            <TempleLogo variant="light" />
          </div>
          <h1 className="mt-5 font-serif text-2xl font-bold text-[#FFF9ED]">
            Devotee Portal Login
          </h1>
          <p className="mt-1.5 text-xs text-[#FFF9ED]/75">
            Sign in securely using your Indian mobile number (+91) and SMS OTP
          </p>
        </div>

        <div className="p-7 sm:p-8">
          {errorMsg && (
            <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-red-800 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-5">
              <div>
                <label
                  htmlFor="devotee-phone"
                  className="block text-sm font-medium text-[#2D1B10] mb-1.5"
                >
                  Indian Mobile Number
                </label>
                <div className="flex rounded-xl border border-[#B88945]/40 overflow-hidden focus-within:border-[#D5A34B] focus-within:ring-2 focus-within:ring-[#D5A34B]/20">
                  <span className="inline-flex items-center gap-1.5 bg-[#FFF9ED] px-3.5 text-sm font-semibold text-[#49301D] border-r border-[#D5A34B]/25">
                    <Phone className="h-3.5 w-3.5 text-[#B88945]" />
                    +91
                  </span>
                  <input
                    id="devotee-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="Enter 10-digit number"
                    className="w-full px-3.5 py-3 text-sm text-[#2D1B10] focus:outline-none tracking-wider"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-[#49301D]/65">
                  Powered by Supabase Phone Authentication. We never store OTPs manually.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <span>Send SMS OTP</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/30 p-3.5 text-xs text-[#49301D]">
                Verification code sent to <strong className="text-[#2D1B10]">{e164Phone}</strong>.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setOtp('');
                    setErrorMsg(null);
                  }}
                  className="text-[#B88945] font-semibold underline ml-1 cursor-pointer"
                >
                  Change number
                </button>
              </div>

              <div>
                <label htmlFor="otp-code" className="block text-sm font-medium text-[#2D1B10] mb-1.5">
                  Enter 6-Digit SMS OTP
                </label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  className="temple-input text-center text-xl font-mono tracking-[0.45em]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying OTP...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verify & Sign In</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs text-[#49301D]/75 pt-1">
                <span>Did not receive the SMS?</span>
                <button
                  type="button"
                  disabled={cooldown > 0 || submitting}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-semibold text-[#49301D] hover:text-[#B88945] disabled:opacity-45 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          <div className="mt-7 pt-5 border-t border-[#D5A34B]/20 text-center text-xs text-[#49301D]/70 space-y-2">
            <p>
              Sign in to view your Seva bookings, Darshanam slots, and verified donation receipts.
            </p>
            <p>
              Temple Administrator?{' '}
              <Link to="/admin/login" className="font-semibold text-[#49301D] underline">
                Admin Portal Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
