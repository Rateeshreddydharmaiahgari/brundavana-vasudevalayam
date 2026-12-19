import { useState } from 'react';
import { Smartphone, Copy, Check, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTemple } from '@/context/TempleContext';
import { formatINRStrict } from '@/utils/formatters';

interface MobilePaymentCardProps {
  amount?: number;
  compact?: boolean;
}

export default function MobilePaymentCard({ amount, compact = false }: MobilePaymentCardProps) {
  const { settings } = useTemple();
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const payNumber = settings?.payment_mobile_number || '8790258615';
  const payName = settings?.payment_account_name || settings?.temple_name || 'BRUNDAVANA VASUDEVALAYAM';
  const upiId = settings?.payment_upi_id?.trim() || '';

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(payNumber);
      setCopiedPhone(true);
      toast.success(`Payment number ${payNumber} copied!`);
      setTimeout(() => setCopiedPhone(false), 2500);
    } catch {
      toast.error('Please copy the number manually.');
    }
  };

  const copyUpi = async () => {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      toast.success(`UPI ID ${upiId} copied!`);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      toast.error('Please copy the UPI ID manually.');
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
              Pay via PhonePe / Google Pay / Paytm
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
          <div className="mt-0.5 text-xs text-[#FFF9ED]/75">Payee: {payName}</div>
        </div>

        <button
          type="button"
          onClick={copyPhone}
          className="btn-primary-gold shrink-0 rounded-xl px-4 py-2.5 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {copiedPhone ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{copiedPhone ? 'Copied!' : 'Copy Number'}</span>
        </button>
      </div>

      {upiId && (
        <div className="mt-3 rounded-xl bg-[#1E120A]/50 border border-[#D5A34B]/25 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-[#FFF9ED]/65 mr-1.5">UPI ID:</span>
            <span className="font-mono font-semibold text-[#FFF9ED]">{upiId}</span>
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

      <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-[#FFF9ED]/85">
        {['PhonePe', 'Google Pay', 'Paytm', 'BHIM UPI'].map((app) => (
          <span
            key={app}
            className="rounded-full bg-white/10 border border-[#D5A34B]/30 px-3 py-1 font-medium"
          >
            {app}
          </span>
        ))}
      </div>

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
