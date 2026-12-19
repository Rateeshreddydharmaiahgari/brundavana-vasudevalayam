import { useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  Eye,
  Flame,
  CalendarDays,
  ClipboardList,
  Users,
  HeartHandshake,
  Images,
  FileEdit,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import TempleLogo from '@/components/common/TempleLogo';
import { useAuth } from '@/context/AuthContext';

export type AdminModuleKey =
  | 'overview'
  | 'timings'
  | 'darshanam'
  | 'seva'
  | 'festivals'
  | 'bookings'
  | 'devotees'
  | 'donations'
  | 'gallery'
  | 'content';

const ADMIN_NAV: Array<{ key: AdminModuleKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
  { key: 'timings', label: 'Temple Timings', icon: Clock },
  { key: 'darshanam', label: 'Darshanam', icon: Eye },
  { key: 'seva', label: 'Seva & Pooja', icon: Flame },
  { key: 'festivals', label: 'Festivals & Events', icon: CalendarDays },
  { key: 'bookings', label: 'Booking Management', icon: ClipboardList },
  { key: 'devotees', label: 'Devotees', icon: Users },
  { key: 'donations', label: 'Donations', icon: HeartHandshake },
  { key: 'gallery', label: 'Gallery Manager', icon: Images },
  { key: 'content', label: 'Website Content', icon: FileEdit },
];

interface AdminLayoutProps {
  activeModule: AdminModuleKey;
  onSelectModule: (module: AdminModuleKey) => void;
  children: React.ReactNode;
}

export default function AdminLayout({
  activeModule,
  onSelectModule,
  children,
}: AdminLayoutProps) {
  const { user, adminRole, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const activeNav = ADMIN_NAV.find((n) => n.key === activeModule);

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#2D1B10] text-[#FFF9ED]">
      <div className="p-5 border-b border-[#D5A34B]/20 flex items-center justify-between">
        <TempleLogo variant="light" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-[#FFF9ED]/70 hover:bg-white/10 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <div className="rounded-xl bg-[#1E120A] border border-[#D5A34B]/25 px-3 py-2 flex items-center gap-2 text-xs">
          <ShieldCheck className="h-4 w-4 text-[#D5A34B] shrink-0" />
          <div className="truncate">
            <div className="font-semibold text-[#D5A34B] uppercase tracking-wider text-[10px]">
              {adminRole?.role.replace('_', ' ') || 'Administrator'}
            </div>
            <div className="truncate text-[#FFF9ED]/75 text-[11px]">
              {user?.phone || user?.email}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectModule(item.key);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#D5A34B] to-[#B88945] text-[#2D1B10] font-semibold shadow'
                  : 'text-[#FFF9ED]/80 hover:bg-[#49301D]/60 hover:text-[#FFF9ED]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#D5A34B]/20 space-y-1.5">
        <a
          href={import.meta.env.BASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#D5A34B]/35 px-3 py-2 text-xs font-medium text-[#D5A34B] hover:bg-[#D5A34B]/10 transition"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>View Public Website</span>
        </a>
        <button
          type="button"
          onClick={() => signOut()}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-[#FFF9ED] hover:bg-red-900/50 transition cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F9F3E6] text-[#2D1B10] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen border-r border-[#D5A34B]/25">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#D5A34B]/25 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg border border-[#D5A34B]/35 p-2 text-[#2D1B10] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-[#B88945] font-semibold">
                Temple Administration
              </div>
              <h1 className="font-serif text-lg sm:text-xl font-bold text-[#2D1B10]">
                {activeNav?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-emerald-800 font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Supabase Connected
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
