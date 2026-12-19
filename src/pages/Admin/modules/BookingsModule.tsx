import { useEffect, useMemo, useState } from 'react';
import { Search, Download, Check, XCircle, CheckCheck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner, EmptyState } from '@/components/common/LoadingState';
import type { BookingStatus, DarshanamBooking, SevaBooking } from '@/types/database';
import { BOOKING_STATUS_STYLES, exportToCSV, formatDate, formatINR } from '@/utils/formatters';

interface UnifiedBooking {
  id: string;
  kind: 'seva' | 'darshanam';
  reference: string;
  title: string;
  devotee_name: string;
  mobile_number: string;
  preferred_date: string;
  details: string;
  amount: number;
  status: BookingStatus;
  payment_status: string;
  payment_utr: string | null;
  created_at: string;
}

const PAGE_SIZE = 10;

export default function BookingsModule() {
  const [bookings, setBookings] = useState<UnifiedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'seva' | 'darshanam'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  const loadBookings = async () => {
    setLoading(true);
    const [sevaRes, darRes] = await Promise.all([
      supabase.from('seva_bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('darshanam_bookings').select('*').order('created_at', { ascending: false }),
    ]);

    if (sevaRes.error) toast.error(sevaRes.error.message);
    if (darRes.error) toast.error(darRes.error.message);

    const unified: UnifiedBooking[] = [
      ...((sevaRes.data ?? []) as SevaBooking[]).map((b) => ({
        id: b.id,
        kind: 'seva' as const,
        reference: b.booking_reference,
        title: b.seva_name_snapshot,
        devotee_name: b.devotee_name,
        mobile_number: b.mobile_number,
        preferred_date: b.preferred_date,
        details: `${b.participants} participant(s)${b.gotra ? ` · Gotra: ${b.gotra}` : ''}`,
        amount: Number(b.amount_snapshot),
        status: b.status,
        payment_status: b.payment_status,
        payment_utr: b.payment_utr ?? null,
        created_at: b.created_at,
      })),
      ...((darRes.data ?? []) as DarshanamBooking[]).map((b) => ({
        id: b.id,
        kind: 'darshanam' as const,
        reference: b.booking_reference,
        title: b.category_name_snapshot,
        devotee_name: b.devotee_name,
        mobile_number: b.mobile_number,
        preferred_date: b.preferred_date,
        details: `${b.devotee_count} devotee(s) · ${b.preferred_slot}`,
        amount: Number(b.amount_snapshot),
        status: b.status,
        payment_status: b.payment_status,
        payment_utr: b.payment_utr ?? null,
        created_at: b.created_at,
      })),
    ].sort((a, b) => b.created_at.localeCompare(a.created_at));

    setBookings(unified);
    setLoading(false);
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (dateFilter && b.preferred_date !== dateFilter) return false;
      if (
        q &&
        !b.devotee_name.toLowerCase().includes(q) &&
        !b.mobile_number.toLowerCase().includes(q) &&
        !b.reference.toLowerCase().includes(q) &&
        !b.title.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, search, kindFilter, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const updateStatus = async (item: UnifiedBooking, nextStatus: BookingStatus) => {
    const ok = window.confirm(
      `Change booking ${item.reference} (${item.devotee_name}) status to "${nextStatus.toUpperCase()}"?`,
    );
    if (!ok) return;

    const table = item.kind === 'seva' ? 'seva_bookings' : 'darshanam_bookings';
    const { error } = await supabase.from(table).update({ status: nextStatus }).eq('id', item.id);
    if (error) {
      toast.error(error.message);
      return;
    }

    await logAdminAction(`booking_${nextStatus}`, table, item.id, {
      reference: item.reference,
      devotee: item.devotee_name,
    });
    toast.success(`Booking ${item.reference} marked as ${nextStatus}.`);
    await loadBookings();
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.error('No bookings match the current filter to export.');
      return;
    }
    exportToCSV(
      `brundavana-bookings-${new Date().toISOString().slice(0, 10)}`,
      filtered.map((b) => ({
        Reference: b.reference,
        Type: b.kind.toUpperCase(),
        Service: b.title,
        Devotee: b.devotee_name,
        Mobile: b.mobile_number,
        PreferredDate: b.preferred_date,
        Details: b.details,
        AmountINR: b.amount,
        Status: b.status,
        PaymentStatus: b.payment_status,
        CreatedAt: b.created_at,
      })),
    );
    toast.success(`Exported ${filtered.length} bookings to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="temple-card rounded-2xl p-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-[#B88945] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by devotee name, mobile, or reference..."
            className="temple-input pl-10"
          />
        </div>

        <select
          value={kindFilter}
          onChange={(e) => {
            setKindFilter(e.target.value as typeof kindFilter);
            setPage(1);
          }}
          className="temple-input w-auto min-w-[140px]"
        >
          <option value="all">All Categories</option>
          <option value="seva">Seva & Pooja</option>
          <option value="darshanam">Darshanam</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as typeof statusFilter);
            setPage(1);
          }}
          className="temple-input w-auto min-w-[140px]"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          className="temple-input w-auto"
          aria-label="Filter by date"
        />

        <button
          type="button"
          onClick={handleExport}
          className="btn-primary-gold rounded-xl px-4 py-2.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>

        <button
          type="button"
          onClick={loadBookings}
          className="btn-outline-gold rounded-xl px-3 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer"
          aria-label="Refresh bookings"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Table */}
      <div className="temple-card rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading bookings..." />
        ) : paginated.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No Bookings Found"
              description="Adjust your search or filters, or wait for devotees to submit new bookings."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#2D1B10] text-[#FFF9ED] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Reference & Type</th>
                  <th className="px-4 py-3.5">Devotee</th>
                  <th className="px-4 py-3.5">Service & Details</th>
                  <th className="px-4 py-3.5">Preferred Date</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5A34B]/15">
                {paginated.map((b) => (
                  <tr key={`${b.kind}-${b.id}`} className="hover:bg-[#FFF9ED]/70">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-[#49301D]">
                        {b.reference}
                      </div>
                      <span className="inline-block mt-1 rounded bg-[#F6ECD7] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#49301D]">
                        {b.kind}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#2D1B10]">{b.devotee_name}</div>
                      <div className="text-xs text-[#49301D]/75">{b.mobile_number}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#2D1B10]">{b.title}</div>
                      <div className="text-xs text-[#49301D]/75">{b.details}</div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium">
                      {formatDate(b.preferred_date)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs font-semibold">
                      <div>{formatINR(b.amount)}</div>
                      {b.payment_utr && (
                        <div className="font-mono text-[10px] font-normal text-emerald-800 mt-0.5">
                          UTR: {b.payment_utr}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                          BOOKING_STATUS_STYLES[b.status] || ''
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {b.status !== 'confirmed' && b.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(b, 'confirmed')}
                            title="Confirm Booking"
                            className="rounded-lg bg-emerald-50 border border-emerald-200 p-1.5 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {b.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(b, 'completed')}
                            title="Mark Completed"
                            className="rounded-lg bg-blue-50 border border-blue-200 p-1.5 text-blue-800 hover:bg-blue-100 cursor-pointer"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {b.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(b, 'rejected')}
                            title="Reject Booking"
                            className="rounded-lg bg-red-50 border border-red-200 p-1.5 text-red-700 hover:bg-red-100 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filtered.length > PAGE_SIZE && (
          <div className="px-5 py-3.5 border-t border-[#D5A34B]/20 flex items-center justify-between text-xs">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-outline-gold rounded-lg px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-outline-gold rounded-lg px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
