import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  XCircle,
  KeyRound,
  Copy,
  Check,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import TempleLogo from '@/components/common/TempleLogo';
import { supabase } from '@/lib/supabase';
import { logAdminAction } from '@/services/auditService';

function generateStrongPassword(length = 24): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const special = '!@#$%^&*()-_=+[]{}';
  const all = upper + lower + digits + special;

  const getRand = (max: number) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  };

  const chars = [
    upper[getRand(upper.length)],
    lower[getRand(lower.length)],
    digits[getRand(digits.length)],
    special[getRand(special.length)],
  ];
  while (chars.length < length) {
    chars.push(all[getRand(all.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = getRand(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export default function AdminResetPasswordPage() {
  const navigate = useNavigate();
  const [sessionReady, setSessionReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    // Supabase automatically exchanges recovery/invite tokens from URL hash/code
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || session) {
        setSessionReady(true);
        setChecking(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session) {
        setSessionReady(true);
      }
      setChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const checks = {
    length: password.length >= 20,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    match: password.length > 0 && password === confirmPassword,
  };
  const allValid = Object.values(checks).every(Boolean);

  const handleGenerate = () => {
    const pwd = generateStrongPassword(24);
    setPassword(pwd);
    setConfirmPassword(pwd);
    setShowPassword(true);
    setCopied(false);
    toast.success('24-character cryptographic password generated locally. Save it in your password manager.');
  };

  const handleCopy = async () => {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
    toast.success('Copied to clipboard. Store it securely in a password manager.');
    setTimeout(() => setCopied(false), 3000);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!allValid) {
      setErrorMsg('Please meet all administrator password strength requirements.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setSubmitting(false);
      setErrorMsg(error.message);
      return;
    }

    await logAdminAction('admin_password_updated', 'auth', null, {
      min_length_enforced: 20,
    });
    setSubmitting(false);
    setDone(true);
    toast.success('Administrator password updated securely!');
    setTimeout(() => navigate('/admin/dashboard', { replace: true }), 1800);
  };

  return (
    <div className="min-h-screen bg-[#1E120A] text-[#FFF9ED] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-3xl bg-[#2D1B10] border border-[#D5A34B]/35 shadow-2xl overflow-hidden">
        <div className="p-7 border-b border-[#D5A34B]/20 text-center">
          <div className="flex justify-center">
            <TempleLogo variant="light" />
          </div>
          <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-bold text-[#FFF9ED]">
            Set Administrator Password
          </h1>
          <p className="mt-1.5 text-xs text-[#FFF9ED]/70">
            Configure a high-entropy password (20+ characters) for your Super Admin account.
          </p>
        </div>

        <div className="p-7 sm:p-8">
          {checking ? (
            <div className="py-10 text-center text-sm text-[#FFF9ED]/75 flex flex-col items-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-[#D5A34B]" />
              <span>Validating secure account setup link...</span>
            </div>
          ) : done ? (
            <div className="py-6 text-center space-y-4">
              <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
              <h2 className="font-serif text-2xl font-bold">Password Configured</h2>
              <p className="text-xs text-[#FFF9ED]/75">
                Redirecting you to the Temple Administration Dashboard...
              </p>
            </div>
          ) : !sessionReady ? (
            <div className="space-y-4 text-center">
              <AlertCircle className="h-10 w-10 text-[#D5A34B] mx-auto" />
              <h2 className="font-serif text-xl font-bold">Setup Link Required or Expired</h2>
              <p className="text-xs text-[#FFF9ED]/75 leading-relaxed">
                Open the password setup / recovery link sent to your authorized administrator email,
                or request a fresh reset link from the Admin Login screen.
              </p>
              <Link
                to="/admin/login"
                className="btn-primary-gold inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm"
              >
                Go to Admin Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-5">
              {errorMsg && (
                <div className="rounded-xl bg-red-950/60 border border-red-400/40 p-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[#FFF9ED]/80 font-medium">
                  Need a cryptographic password?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5A34B]/50 px-3 py-1.5 text-xs font-medium text-[#D5A34B] hover:bg-[#D5A34B]/15 cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Generate 24-Char Password
                  </button>
                  {password && (
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-[#FFF9ED] hover:bg-white/20 cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FFF9ED]/80 mb-1.5">
                  New Administrator Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[#D5A34B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 20 characters"
                    className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 pl-10 pr-11 py-3 text-sm font-mono text-[#FFF9ED] focus:outline-none focus:border-[#D5A34B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FFF9ED]/60 hover:text-[#D5A34B] cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#FFF9ED]/80 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl bg-[#1E120A] border border-[#D5A34B]/30 px-4 py-3 text-sm font-mono text-[#FFF9ED] focus:outline-none focus:border-[#D5A34B]"
                />
              </div>

              {/* Password Strength Checklist */}
              <div className="rounded-xl bg-[#1E120A] border border-[#D5A34B]/20 p-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[
                  { ok: checks.length, label: 'At least 20 characters' },
                  { ok: checks.upper, label: 'Uppercase letter (A-Z)' },
                  { ok: checks.lower, label: 'Lowercase letter (a-z)' },
                  { ok: checks.digit, label: 'Number (0-9)' },
                  { ok: checks.special, label: 'Special character (!@#$...)' },
                  { ok: checks.match, label: 'Passwords match' },
                ].map((rule) => (
                  <div
                    key={rule.label}
                    className={`flex items-center gap-1.5 ${
                      rule.ok ? 'text-emerald-400' : 'text-[#FFF9ED]/50'
                    }`}
                  >
                    {rule.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting || !allValid}
                className="btn-primary-gold w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Save Strong Password & Continue</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
