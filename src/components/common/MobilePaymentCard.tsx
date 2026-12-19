import { useState } from 'react';
import {
  Smartphone,
  Copy,
  Check,
  ShieldCheck,
  ExternalLink,
  QrCode,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { useTemple } from '@/context/TempleContext';
import { formatINRStrict } from '@/utils/formatters';

interface MobilePaymentCardProps {
  amount?: number;
  note?: string;
  compact?: boolean;
}

interface UpiAppConfig {
  id: 'phonepe' | 'gpay' | 'paytm' | 'bhim';
  name: string;
  subtitle: string;
  accent: string;
  webUrl: string;
  buildDeepLink: (params: string) => string;
}

const UPI_APPS: UpiAppConfig[] = [
  {
    id: 'phonepe',
    name: 'PhonePe',
    subtitle: 'Open PhonePe',
    accent: 'hover:border-[#7B4CE2] hover:bg-[#5F259F]/25',
    webUrl: 'https://www.phonepe.com/',
    buildDeepLink: (params) => `phonepe://pay?${params}`,
  },
  {
    id: 'gpay',
    name: 'Google Pay',
    subtitle: 'Open GPay',
    accent: 'hover:border-[#4285F4] hover:bg-[#4285F4]/20',
    webUrl: 'https://pay.google.com/',
    buildDeepLink: (params) => `tez://upi/pay?${params}`,
  },
  {
    id: 'paytm',
    name: 'Paytm',
    subtitle: 'Open Paytm',
    accent: 'hover:border-[#00BAF2] hover:bg-[#00BAF2]/20',
    webUrl: 'https://paytm.com/',
    buildDeepLink: (params) => `paytmmp://pay?${params}`,
  },
  {
    id: 'bhim',
    name: 'BHIM UPI',
    subtitle: 'Any UPI App',
    accent: 'hover:border-[#F58220] hover:bg-[#F58220]/20',
    webUrl: 'https://www.bhimupi.org.in/',
    buildDeepLink: (params) => `upi://pay?${params}`,
  },
];

function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export default function MobilePaymentCard({
  amount,
  note = 'Brundavana Vasudevalayam Offering',
  compact = false,
}: MobilePaymentCardProps) {
  const { settings } = useTemple();
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [selectedApp, setSelectedApp] = useState<UpiAppConfig | null>(null);

  const payNumber = (settings?.payment_mobile_number || '8790258615').replace(/\D/g, '').slice(-10) || '8790258615';
  const payName =
    settings?.payment_account_name || settings?.temple_name || 'BRUNDAVANA VASUDEVALAYAM';
  const configuredUpiId = settings?.payment_upi_id?.trim() || '';
  const effectiveUpiId = configuredUpiId || `${payNumber}@upi`;

  const buildUpiQueryParams = () => {
    const params = new URLSearchParams({
      pa: effectiveUpiId,
      pn: payName,
      cu: 'INR',
      tn: note,
    });
    if (typeof amount === 'number' && amount > 0) {
      params.set('am', amount.toFixed(2));
    }
    return params.toString();
  };

  const standardUpiUri = `upi://pay?${buildUpiQueryParams()}`;

  const copyPhone = async (silent = false) => {
    try {
      await navigator.clipboard.writeText(payNumber);
      setCopiedPhone(true);
      if (!silent) toast.success(`Payment number ${payNumber} copied!`);
      setTimeout(() => setCopiedPhone(false), 2500);
    } catch {
      if (!silent) toast.error('Please copy the number manually.');
    }
  };

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUpiId);
      setCopiedUpi(true);
      toast.success(`UPI ID ${effectiveUpiId} copied!`);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      toast.error('Please copy the UPI ID manually.');
    }
  };

  const handleAppClick = async (app: UpiAppConfig) => {
    await copyPhone(true);
    setSelectedApp(app);
    const params = buildUpiQueryParams();

    if (isMobileDevice()) {
      const deepLink = app.buildDeepLink(params);
      toast.success(`Opening ${app.name} to pay +91 ${payNumber}...`);
      window.location.href = deepLink;
      // If the app is not installed on mobile, provide fallback after short delay
      setTimeout(() => {
        if (!document.hidden) {
          setShowQr(true);
        }
      }, 1600);
    } else {
      // On desktop: show scannable UPI QR code AND open the official payment website in a new tab
      setShowQr(true);
      toast.success(
        `Opening ${app.name} & copied ${payNumber}. You can also scan the UPI QR code below.`,
      );
      window.open(app.webUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div
      className={`rounded-2xl bg-gradient-to-br from-[#2D1B10] to-[#49301D] text-[#FFF9ED] border border-[#D5A34B]/45 shadow-lg ${
        compact ? 'p-5' : 'p-6 sm:p-7'
      }`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D5A34B]/20 border border-[#D5A34B]/50 text-[#D5A34B]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#D5A34B] font-semibold">
              Direct Mobile UPI Payment
            </div>
            <div className="font-serif text-lg font-bold text-[#FFF9ED]">
              Tap an App to Pay Directly
            </div>
          </div>
        </div>
        {typeof amount === 'number' && amount > 0 && (
          <div className="rounded-xl bg-[#D5A34B] text-[#2D1B10] px-3.5 py-1.5 font-serif text-lg font-bold">
            {formatINRStrict(amount)}
          </div>
        )}
      </div>

      {/* Prominent Mobile Number Display */}
      <div className="mt-5 rounded-xl bg-[#1E120A]/80 border border-[#D5A34B]/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-[#FFF9ED]/65">
            Official Temple Payment Mobile Number
          </div>
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold tracking-wider text-[#D5A34B]">
            +91 {payNumber}
          </div>
          <div className="mt-0.5 text-xs text-[#FFF9ED]/80">Payee: {payName}</div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyPhone(false)}
            className="btn-primary-gold rounded-xl px-4 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedPhone ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copiedPhone ? 'Copied!' : 'Copy Number'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowQr((s) => !s)}
            className="rounded-xl border border-[#D5A34B]/50 bg-white/5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#FFF9ED] hover:bg-[#D5A34B]/15 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="h-4 w-4 text-[#D5A34B]" />
            <span>{showQr ? 'Hide QR' : 'Scan QR'}</span>
          </button>
        </div>
      </div>

      {configuredUpiId && (
        <div className="mt-3 rounded-xl bg-[#1E120A]/50 border border-[#D5A34B]/25 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-[#FFF9ED]/65 mr-1.5">UPI ID:</span>
            <span className="font-mono font-semibold text-[#FFF9ED]">{configuredUpiId}</span>
          </div>
          <button
            type="button"
            onClick={copyUpi}
            className="text-[#D5A34B] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {copiedUpi ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      )}

      {/* Clickable Payment App Buttons */}
      <div className="mt-4">
        <div className="text-[11px] uppercase tracking-wider text-[#FFF9ED]/65 mb-2.5">
          Click to Open Your Preferred Payment App
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {UPI_APPS.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => handleAppClick(app)}
              className={`group rounded-xl border border-[#D5A34B]/35 bg-white/10 px-3 py-3 text-left transition cursor-pointer ${app.accent}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-xs sm:text-sm text-[#FFF9ED]">{app.name}</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#D5A34B] group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="mt-0.5 text-[10px] text-[#FFF9ED]/70">{app.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Interactive UPI QR Panel */}
      {showQr && (
        <div className="mt-4 rounded-2xl bg-[#FFF9ED] text-[#2D1B10] p-5 border border-[#D5A34B] flex flex-col sm:flex-row items-center gap-5">
          <div className="bg-white p-3 rounded-xl border border-[#D5A34B]/35 shadow-sm shrink-0">
            <QRCodeSVG
              value={standardUpiUri}
              size={148}
              bgColor="#FFFFFF"
              fgColor="#2D1B10"
              level="M"
            />
          </div>
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B88945]">
                {selectedApp ? `Scan with ${selectedApp.name}` : 'Scan with Any UPI App'}
              </span>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="rounded-full p-1 text-[#49301D]/60 hover:bg-[#D5A34B]/15 cursor-pointer"
                aria-label="Close QR panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="font-serif text-lg font-bold text-[#2D1B10]">{payName}</div>
            <div className="text-xs text-[#49301D]/80">
              Mobile: <strong className="font-mono">+91 {payNumber}</strong>
              {typeof amount === 'number' && amount > 0 && (
                <>
                  {' '}
                  · Amount: <strong>{formatINRStrict(amount)}</strong>
                </>
              )}
            </div>
            {selectedApp && (
              <a
                href={selectedApp.webUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#49301D] px-3.5 py-2 text-xs font-medium text-[#FFF9ED] hover:bg-[#2D1B10] transition"
              >
                <span>Open {selectedApp.name} Website</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#D5A34B]" />
              </a>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 pt-3.5 border-t border-[#D5A34B]/20 flex items-start gap-2 text-xs text-[#FFF9ED]/80 leading-relaxed">
        <ShieldCheck className="h-4 w-4 text-[#D5A34B] shrink-0 mt-0.5" />
        <span>
          {settings?.payment_instructions ||
            `Send your offering to ${payNumber} using PhonePe, Google Pay, or Paytm, then enter the 12-digit UTR / Transaction ID below for temple office verification.`}
        </span>
      </div>
    </div>
  );
}
