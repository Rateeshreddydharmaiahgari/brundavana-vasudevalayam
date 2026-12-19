import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Phone,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  AlertCircle,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import TempleLogo from '@/components/common/TempleLogo';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { normalizeIndianPhone } from '@/utils/formatters';

export default function AdminLoginPage() {
  const { user, isAdmin, loading, sendPhoneOtp, verifyPhoneOtp, signInWithEmailPassword } =
    useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'email' | 'otp' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [phoneInput, setPhoneInput] = useState('');
  const [e164Phone, setE164Phone] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otpCode, setOtpCode] = useState('');

  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, isAdmin, loading, navigate]);

  const checkRateLimit = async (identifier: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc('check_admin_login_rate_limit', {
        p_identifier: identifier,
      });
      if (error || !data) return true;
      const res = data as { allowed: boolean; retry_after_seconds: number };
      if (!res.allowed) {
        const mins = Math.ceil((res.retry_after_seconds || 60) / 60);
        setErrorMsg(
          `Too many failed login attempts. Please wait approximately ${mins} minute(s) before trying again.`,
        );
        return false;
      }
      return true;
    } catch {
      return true;
    }
  };

  const recordAttempt = async (identifier: string, succeeded: boolean) => {
    try {
      await supabase.rpc('record_admin_login_attempt', {
        p_identifier: identifier,
        p_succeeded: succeeded,
      });
    } catch {
      // Non-blocking audit call
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const identifier = email.trim().toLowerCase();

    const allowed = await checkRateLimit(identifier);
    if (!allowed) return;

    setSubmitting(true);
    const { error } = await signInWithEmailPassword(identifier, password);
    setSubmitting(false);

    if (error) {
      await recordAttempt(identifier, false);
      setErrorMsg(error);
      return;
    }

    await recordAttempt(identifier, true);
    toast.success('Authenticated. Verifying administrator role...');
    navigate('/admin/dashboard', { replace: true });
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const normalized = normalizeIndianPhone(phoneInput);
    if (!normalized) {
      setErrorMsg('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    const allowed = await checkRateLimit(normalized);
    if (!allowed) return;

    setSubmitting(true);
    const { error } = await sendPhoneOtp(normalized);
    setSubmitting(false);
    if (error) {
      await recordAttempt(normalized, false);
      setErrorMsg(error);
      return;
    }
    setE164Phone(normalized);
    setOtpStep('code');
    toast.success(`OTP sent to ${normalized}`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const { error } = await verifyPhoneOtp(e164Phone, otpCode);
    setSubmitting(false);
    if (error) {
      await recordAttempt(e164Phone, false);
      setErrorMsg(error);
      return;
    }
    await recordAttempt(e164Phone, true);
    navigate('/admin/dashboard', { replace: true });
  };

  const handleRequestPasswordSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResetSent(false);
    const identifier = email.trim().toLowerCase();
    if (!identifier) {
      setErrorMsg('Enter your administrator email address.');
      return;
    }

    setSubmitting(true);
    const redirectTo = `${window.location.origin}/admin/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(identifier, {
      redirectTo,
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setResetSent(true);
    toast.success('If this email is registered, a secure password setup link has been dispatched.');
  };

  return (
    <div className="min-h-screen bg-[#1E120A] text-[#FFF9ED] flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#FFF9ED]/70 hover:text-[#D5A34B] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Public Website</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-[#D5A34B]">
            <ShieldCheck className="h-3.5 w-3.5" /> Restricted Access
          </span>
        </div>

        <div className="rounded-3xl bg-[#2D1B10] border border-[#D5A34B]/35 shadow-2xl overflow-hidden">
          <div className="p-7 sm:p-8 border-b border-[#D5A34B]/20 text-center">
            <div className="flex justify-center">
              <TempleLogo variant="light" />
            </div>
            <h1 className="mt-5 font-serif text-2xl sm:text-3xl font-bold text-[#FFF9ED]">
              Temple Administration Portal
            </h1>
            <p className="mt-1.5 text-xs text-[#FFF9ED]/70">
              Authorized temple administrators only. Privileges are enforced server-side via
              database Row Level Security and rate-limited login protection.
            </p>
          </div>

          <div className="p-7 sm:p-8">
            {/* Auth Method Toggle */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#1E120A] p-1 border border-[#D5A34B]/20 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('email');
                  setErrorMsg(null);
                  setResetSent(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === 'email' || mode === 'reset'
                    ? 'bg-[#D5A34B] text-[#2D1B10]'
                    : 'text-[#FFF9ED]/70 hover:text-[#FFF9ED]'
                }`}
              >
                Admin Email Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('otp');
                  setErrorMsg(null);
                  setResetSent(false);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === 'otp'
                    ? 'bg-[#D5A34B] text-[#2D1B10]'
                    : 'text-[#FFF9ED]/70 hover:text-[#FFF9ED]'
                }`}
              >
                Mobile OTP (+91)
              </button>
            </div>

            {errorMsg && (
              <div className="mb-5 rounded-xl bg-red-950/60 border border-red-400/40 p-3.5 text-xs text-red-200 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {mode === 'email' ? (
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#FFF9ED]/80 mb-1.5">
                    Administrator Email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#D5A34B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter authorized admin email"
                      className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 pl-10 pr-4 py-3 text-sm text-[#FFF9ED] placeholder:text-[#FFF9ED]/35 focus:outline-none focus:border-[#D5A34B]"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-[#FFF9ED]/80">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg(null);
                        setResetSent(false);
                      }}
                      className="text-[11px] text-[#D5A34B] hover:underline cursor-pointer"
                    >
                      Set / Reset Password
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#D5A34B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 pl-10 pr-4 py-3 text-sm text-[#FFF9ED] placeholder:text-[#FFF9ED]/35 focus:outline-none focus:border-[#D5A34B]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Sign In to Admin Portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            ) : mode === 'reset' ? (
              <form onSubmit={handleRequestPasswordSetup} className="space-y-4">
                {resetSent ? (
                  <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/40 p-4 text-xs text-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Password Setup Link Requested</span>
                    </div>
                    <p>
                      Check your email inbox for the secure Supabase link to set a strong
                      administrator password.
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-[#FFF9ED]/75 leading-relaxed">
                      Enter your authorized administrator email to receive a one-time Supabase
                      secure link to set or reset your password.
                    </p>
                    <div>
                      <label className="block text-xs font-medium text-[#FFF9ED]/80 mb-1.5">
                        Administrator Email
                      </label>
                      <div className="relative">
                        <Mail className="h-4 w-4 text-[#D5A34B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter authorized admin email"
                          className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 pl-10 pr-4 py-3 text-sm text-[#FFF9ED] focus:outline-none focus:border-[#D5A34B]"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <KeyRound className="h-4 w-4" />
                          <span>Send Secure Password Link</span>
                        </>
                      )}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMode('email');
                    setErrorMsg(null);
                  }}
                  className="w-full text-center text-xs text-[#D5A34B] hover:underline pt-1 cursor-pointer"
                >
                  Back to Email & Password Login
                </button>
              </form>
            ) : otpStep === 'phone' ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#FFF9ED]/80 mb-1.5">
                    Authorized Admin Mobile (+91)
                  </label>
                  <div className="flex rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 overflow-hidden">
                    <span className="inline-flex items-center gap-1 px-3.5 text-xs font-semibold text-[#D5A34B] border-r border-[#D5A34B]/20">
                      <Phone className="h-3.5 w-3.5" /> +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="w-full bg-transparent px-3.5 py-3 text-sm text-[#FFF9ED] focus:outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send Admin OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="text-xs text-[#FFF9ED]/80">
                  Enter OTP sent to <strong className="text-[#D5A34B]">{e164Phone}</strong>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 px-4 py-3 text-center text-lg font-mono tracking-[0.4em] text-[#FFF9ED] focus:outline-none focus:border-[#D5A34B]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Verify & Enter'}
                </button>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-[#D5A34B]/15 text-[11px] text-[#FFF9ED]/55 leading-relaxed text-center">
              Public administrator registration is permanently disabled. Administrator roles are
              assigned strictly through trusted server-side database policies.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
