import { useEffect, useState } from 'react';
import {
  Users,
  ClipboardList,
  CalendarClock,
  HeartHandshake,
  Clock,
  Sparkles,
  Activity,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { AdminDashboardStats, AuditLog, SevaBooking } from '@/types/database';
import { BOOKING_STATUS_STYLES, formatDate, formatDateTime, formatINRStrict } from '@/utils/formatters';

export default function OverviewModule() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [recentBookings, setRecentBookings] = useState<SevaBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [statsRes, logsRes, bookingsRes] = await Promise.all([
        supabase.rpc('get_admin_dashboard_stats'),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
        supabase
          .from('seva_bookings')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      if (statsRes.error) throw statsRes.error;
      setStats(statsRes.data as AdminDashboardStats);
      setRecentLogs((logsRes.data ?? []) as AuditLog[]);
      setRecentBookings((bookingsRes.data ?? []) as SevaBooking[]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) return <LoadingSpinner label="Loading live database statistics..." />;

  const statCards = [
    {
      label: 'Total Devotees',
      value: stats?.total_devotees ?? 0,
      sub: 'Registered devotee accounts',
      icon: Users,
    },
    {
      label: 'Total Bookings',
      value: stats?.total_bookings ?? 0,
      sub: `${stats?.total_seva_bookings ?? 0} Seva · ${stats?.total_darshanam_bookings ?? 0} Darshanam`,
      icon: ClipboardList,
    },
    {
      label: "Today's Bookings",
      value: stats?.todays_bookings ?? 0,
      sub: 'Scheduled for today',
      icon: CalendarClock,
    },
    {
      label: 'Verified Donations',
      value: formatINRStrict(Number(stats?.total_donations_amount ?? 0)),
      sub: `${stats?.verified_donations_count ?? 0} verified receipts`,
      icon: HeartHandshake,
    },
    {
      label: 'Pending Bookings',
      value: stats?.pending_bookings ?? 0,
      sub: 'Awaiting admin confirmation',
      icon: Clock,
    },
    {
      label: 'Upcoming Festivals',
      value: stats?.upcoming_festivals ?? 0,
      sub: `${stats?.unread_messages ?? 0} new contact inquiries`,
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#2D1B10]">
            Real-Time Temple Operations
          </h2>
          <p className="text-xs sm:text-sm text-[#49301D]/75">
            All metrics are queried live from PostgreSQL — zero mock statistics.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="btn-outline-gold rounded-xl px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="temple-card rounded-2xl p-6 flex items-start justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#B88945]">
                  {card.label}
                </div>
                <div className="mt-2 font-serif text-3xl font-bold text-[#2D1B10]">
                  {card.value}
                </div>
                <div className="mt-1 text-xs text-[#49301D]/70">{card.sub}</div>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/40 text-[#49301D]">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Bookings & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="temple-card rounded-2xl p-6">
          <h3 className="font-serif text-xl font-bold text-[#2D1B10]">Recent Seva Bookings</h3>
          {recentBookings.length === 0 ? (
            <p className="mt-4 text-sm text-[#49301D]/70">No Seva bookings recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentBookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/20 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-semibold text-[#B88945]">
                      {b.booking_reference}
                    </div>
                    <div className="font-semibold text-sm text-[#2D1B10] truncate">
                      {b.devotee_name} — {b.seva_name_snapshot}
                    </div>
                    <div className="text-xs text-[#49301D]/70">
                      {formatDate(b.preferred_date)} · {b.mobile_number}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                      BOOKING_STATUS_STYLES[b.status] || ''
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="temple-card rounded-2xl p-6">
          <h3 className="font-serif text-xl font-bold text-[#2D1B10] flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#B88945]" />
            <span>Recent Admin Audit Activity</span>
          </h3>
          {recentLogs.length === 0 ? (
            <p className="mt-4 text-sm text-[#49301D]/70">
              Admin actions (updates, confirmations, uploads) are logged here automatically.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/20 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#2D1B10] uppercase">
                      {log.action} · {log.entity_type}
                    </span>
                    <span className="text-[#49301D]/60">{formatDateTime(log.created_at)}</span>
                  </div>
                  {log.actor_phone && (
                    <div className="mt-1 text-[#49301D]/70">By: {log.actor_phone}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
