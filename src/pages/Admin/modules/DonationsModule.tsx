import { useEffect, useMemo, useState } from 'react';
import { Download, Printer, Search, RefreshCw, X, ShieldCheck, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTemple } from '@/context/TempleContext';
import { adminVerifyDonation } from '@/services/paymentService';
import { LoadingSpinner, EmptyState } from '@/components/common/LoadingState';
import type { Donation } from '@/types/database';
import {
  BOOKING_STATUS_STYLES,
  exportToCSV,
  formatDateTime,
  formatINRStrict,
} from '@/utils/formatters';

export default function DonationsModule() {
  const { settings } = useTemple();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [receiptDonation, setReceiptDonation] = useState<Donation | null>(null);

  const loadDonations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('donations')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setDonations((data ?? []) as Donation[]);
    setLoading(false);
  };

  useEffect(() => {
    loadDonations();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return donations.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && d.payment_status !== statusFilter) return false;
      if (dateFilter && !d.created_at.startsWith(dateFilter)) return false;
      if (
        q &&
        !d.devotee_name.toLowerCase().includes(q) &&
        !d.mobile_number.toLowerCase().includes(q) &&
        !d.transaction_reference.toLowerCase().includes(q) &&
        !(d.receipt_number || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [donations, search, categoryFilter, statusFilter, dateFilter]);

  const verifiedTotal = filtered
    .filter((d) => d.payment_status === 'verified')
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const handleVerifyDonation = async (d: Donation) => {
    const ok = window.confirm(
      `Confirm receipt of ₹${Number(d.amount)} (UTR: ${d.payment_utr || 'N/A'}) from ${d.devotee_name} and issue official verified receipt?`,
    );
    if (!ok) return;
    try {
      const verified = await adminVerifyDonation(d.id);
      toast.success(`Verified! Receipt ${verified.receipt_number} issued.`);
      await loadDonations();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to verify donation.');
    }
  };

  const handleExport = () => {
    if (filtered.length === 0) return toast.error('No donations to export.');
    exportToCSV(
      `brundavana-donations-${new Date().toISOString().slice(0, 10)}`,
      filtered.map((d) => ({
        ReceiptNumber: d.receipt_number || '',
        TransactionReference: d.transaction_reference,
        UTRReference: d.payment_utr || d.razorpay_payment_id || '',
        DevoteeName: d.devotee_name,
        Mobile: d.mobile_number,
        Email: d.email || '',
        Category: d.category,
        AmountINR: d.amount,
        PaymentStatus: d.payment_status,
        VerifiedAt: d.verified_at || '',
        CreatedAt: d.created_at,
      })),
    );
    toast.success(`Exported ${filtered.length} donation records.`);
  };

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="rounded-2xl bg-[#2D1B10] text-[#FFF9ED] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#D5A34B]">
            Verified Donations (Current Filter)
          </div>
          <div className="mt-1 font-serif text-3xl font-bold">
            {formatINRStrict(verifiedTotal)}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#FFF9ED]/80">
          <ShieldCheck className="h-4 w-4 text-[#D5A34B]" />
          <span>Verify incoming UPI UTR references before issuing official temple receipts.</span>
        </div>
      </div>

      {/* Filters */}
      <div className="temple-card rounded-2xl p-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[#B88945] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search devotee, reference, or receipt..."
            className="temple-input pl-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="temple-input w-auto"
        >
          <option value="all">All Categories</option>
          <option value="General Donation">General Donation</option>
          <option value="Temple Development">Temple Development</option>
          <option value="Annadanam">Annadanam</option>
          <option value="Festival Donations">Festival Donations</option>
          <option value="Custom Donation">Custom Donation</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="temple-input w-auto"
        >
          <option value="all">All Statuses</option>
          <option value="verified">Verified</option>
          <option value="created">Created / Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="temple-input w-auto"
        />
        <button
          type="button"
          onClick={handleExport}
          className="btn-primary-gold rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
        <button
          type="button"
          onClick={loadDonations}
          className="btn-outline-gold rounded-xl p-2.5 cursor-pointer"
          aria-label="Refresh donations"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Table */}
      <div className="temple-card rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading donation transactions..." />
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No Donations Recorded Yet"
              description="Verified Razorpay donations made through the public Donate page will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#2D1B10] text-[#FFF9ED] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Receipt / Ref</th>
                  <th className="px-4 py-3.5">Devotee</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5A34B]/15">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FFF9ED]/70">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-[#2D1B10]">
                        {d.receipt_number || d.transaction_reference}
                      </div>
                      {(d.payment_utr || d.razorpay_payment_id) && (
                        <div className="font-mono text-[10px] text-[#49301D]/65">
                          UTR: {d.payment_utr || d.razorpay_payment_id}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#2D1B10]">{d.devotee_name}</div>
                      <div className="text-xs text-[#49301D]/75">{d.mobile_number}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">{d.category}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#2D1B10]">
                      {formatINRStrict(Number(d.amount))}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          BOOKING_STATUS_STYLES[d.payment_status] || ''
                        }`}
                      >
                        {d.payment_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      {formatDateTime(d.verified_at || d.created_at)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {d.payment_status === 'verified' ? (
                        <button
                          type="button"
                          onClick={() => setReceiptDonation(d)}
                          className="btn-outline-gold rounded-lg px-2.5 py-1 text-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" /> Receipt
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleVerifyDonation(d)}
                          className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Receipt Modal */}
      {receiptDonation && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border-2 border-[#D5A34B] p-7 shadow-2xl space-y-5">
            <div className="flex justify-between items-start border-b border-[#D5A34B]/25 pb-4">
              <div>
                <div className="text-[11px] uppercase tracking-[0.2em] text-[#B88945] font-semibold">
                  Official Verified Receipt
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">
                  {settings?.temple_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptDonation(null)}
                className="p-1.5 rounded-full hover:bg-[#FFF9ED] no-print cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#B88945] uppercase">Receipt No</span>
                <div className="font-mono font-bold text-[#2D1B10]">
                  {receiptDonation.receipt_number}
                </div>
              </div>
              <div>
                <span className="text-[#B88945] uppercase">Transaction Ref</span>
                <div className="font-mono font-semibold text-[#2D1B10]">
                  {receiptDonation.transaction_reference}
                </div>
              </div>
              <div>
                <span className="text-[#B88945] uppercase">Devotee</span>
                <div className="font-semibold text-[#2D1B10]">{receiptDonation.devotee_name}</div>
              </div>
              <div>
                <span className="text-[#B88945] uppercase">Mobile</span>
                <div className="font-semibold text-[#2D1B10]">{receiptDonation.mobile_number}</div>
              </div>
              <div>
                <span className="text-[#B88945] uppercase">Category</span>
                <div className="font-semibold text-[#2D1B10]">{receiptDonation.category}</div>
              </div>
              <div>
                <span className="text-[#B88945] uppercase">Amount</span>
                <div className="font-serif text-lg font-bold text-emerald-800">
                  {formatINRStrict(Number(receiptDonation.amount))}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#49301D]/75 border-t border-[#D5A34B]/20 pt-3">
              {settings?.tax_exemption_notice}
            </p>
            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary-gold rounded-xl px-5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
