import { useEffect, useState } from 'react';
import { Search, Eye, X, UserCheck, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner, EmptyState } from '@/components/common/LoadingState';
import type { DarshanamBooking, Donation, Profile, SevaBooking } from '@/types/database';
import { formatDate, formatINR, formatINRStrict } from '@/utils/formatters';

export default function DevoteesModule() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Profile | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [history, setHistory] = useState<{
    sevas: SevaBooking[];
    darshanam: DarshanamBooking[];
    donations: Donation[];
  }>({ sevas: [], darshanam: [], donations: [] });

  const loadProfiles = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setProfiles((data ?? []) as Profile[]);
    setLoading(false);
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const inspectDevotee = async (p: Profile) => {
    setSelected(p);
    setHistoryLoading(true);
    const [sRes, dRes, donRes] = await Promise.all([
      supabase.from('seva_bookings').select('*').eq('user_id', p.id).order('created_at', { ascending: false }),
      supabase.from('darshanam_bookings').select('*').eq('user_id', p.id).order('created_at', { ascending: false }),
      supabase.from('donations').select('*').eq('user_id', p.id).order('created_at', { ascending: false }),
    ]);
    setHistory({
      sevas: (sRes.data ?? []) as SevaBooking[],
      darshanam: (dRes.data ?? []) as DarshanamBooking[],
      donations: (donRes.data ?? []) as Donation[],
    });
    setHistoryLoading(false);
  };

  const toggleActive = async (p: Profile) => {
    const next = !p.is_active;
    if (!window.confirm(`${next ? 'Re-activate' : 'Suspend'} devotee profile ${p.full_name || p.phone}?`))
      return;
    const { error } = await supabase.from('profiles').update({ is_active: next }).eq('id', p.id);
    if (error) return toast.error(error.message);
    await logAdminAction('toggle_devotee_active', 'profiles', p.id, { is_active: next });
    toast.success(`Profile ${next ? 'activated' : 'suspended'}.`);
    await loadProfiles();
  };

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.full_name || '').toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q) ||
      (p.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="temple-card rounded-2xl p-5 flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[#B88945] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search registered devotees by name, phone, or email..."
            className="temple-input pl-10"
          />
        </div>
        <div className="text-xs text-[#49301D]/70 ml-auto">
          Total Registered: <strong>{filtered.length}</strong>
        </div>
      </div>

      <div className="temple-card rounded-2xl overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading devotee directory..." />
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No Registered Devotees Yet"
              description="Devotee profiles are automatically created when users sign in with Mobile OTP."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#2D1B10] text-[#FFF9ED] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Devotee Name</th>
                  <th className="px-4 py-3.5">Mobile / Email</th>
                  <th className="px-4 py-3.5">Gotra / Nakshatra</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5A34B]/15">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FFF9ED]/70">
                    <td className="px-4 py-3.5 font-semibold text-[#2D1B10]">
                      {p.full_name || 'Unnamed Devotee'}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div>{p.phone || '—'}</div>
                      <div className="text-[#49301D]/70">{p.email || ''}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#49301D]/80">
                      {p.gotra || '—'} {p.nakshatra ? `/ ${p.nakshatra}` : ''}
                    </td>
                    <td className="px-4 py-3.5 text-xs">{formatDate(p.created_at)}</td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          p.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => inspectDevotee(p)}
                          className="btn-outline-gold rounded-lg px-2.5 py-1 text-xs inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" /> History
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(p)}
                          title={p.is_active ? 'Suspend Access' : 'Restore Access'}
                          className="rounded-lg border border-[#D5A34B]/35 p-1.5 text-[#49301D] cursor-pointer"
                        >
                          {p.is_active ? (
                            <UserX className="h-3.5 w-3.5 text-red-700" />
                          ) : (
                            <UserCheck className="h-3.5 w-3.5 text-emerald-700" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Devotee History Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-[#D5A34B]/40 shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-[#D5A34B]/20 pb-4">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#2D1B10]">
                  {selected.full_name || 'Devotee Record'}
                </h3>
                <p className="text-xs text-[#49301D]/75">
                  {selected.phone} {selected.email ? `· ${selected.email}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full p-1.5 hover:bg-[#FFF9ED] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyLoading ? (
              <LoadingSpinner label="Fetching history..." />
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <h4 className="font-semibold uppercase tracking-wider text-[#B88945] mb-2">
                    Seva Bookings ({history.sevas.length})
                  </h4>
                  {history.sevas.length === 0 ? (
                    <p className="text-[#49301D]/60">None</p>
                  ) : (
                    history.sevas.map((s) => (
                      <div key={s.id} className="rounded-lg bg-[#FFF9ED] p-2.5 mb-1.5 flex justify-between">
                        <span>
                          <strong>{s.booking_reference}</strong> — {s.seva_name_snapshot} (
                          {formatDate(s.preferred_date)})
                        </span>
                        <span className="font-semibold">{formatINR(Number(s.amount_snapshot))}</span>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h4 className="font-semibold uppercase tracking-wider text-[#B88945] mb-2">
                    Darshanam Bookings ({history.darshanam.length})
                  </h4>
                  {history.darshanam.length === 0 ? (
                    <p className="text-[#49301D]/60">None</p>
                  ) : (
                    history.darshanam.map((d) => (
                      <div key={d.id} className="rounded-lg bg-[#FFF9ED] p-2.5 mb-1.5 flex justify-between">
                        <span>
                          <strong>{d.booking_reference}</strong> — {d.category_name_snapshot} (
                          {formatDate(d.preferred_date)})
                        </span>
                        <span className="uppercase font-semibold">{d.status}</span>
                      </div>
                    ))
                  )}
                </div>

                <div>
                  <h4 className="font-semibold uppercase tracking-wider text-[#B88945] mb-2">
                    Donations ({history.donations.length})
                  </h4>
                  {history.donations.length === 0 ? (
                    <p className="text-[#49301D]/60">None</p>
                  ) : (
                    history.donations.map((don) => (
                      <div key={don.id} className="rounded-lg bg-[#FFF9ED] p-2.5 mb-1.5 flex justify-between">
                        <span>
                          <strong>{don.receipt_number || don.transaction_reference}</strong> —{' '}
                          {don.category}
                        </span>
                        <span className="font-semibold">
                          {formatINRStrict(Number(don.amount))} ({don.payment_status})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
