import { Loader2, Inbox } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-[#49301D]/75">
      <Loader2 className="h-8 w-8 animate-spin text-[#D5A34B]" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}

export function CardSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-[#D5A34B]/20 bg-white p-5 shadow-sm animate-pulse"
        >
          <div className="h-44 rounded-xl bg-[#F6ECD7]" />
          <div className="mt-4 h-5 w-2/3 rounded bg-[#F6ECD7]" />
          <div className="mt-2 h-4 w-full rounded bg-[#FFF9ED]" />
          <div className="mt-2 h-4 w-4/5 rounded bg-[#FFF9ED]" />
          <div className="mt-5 h-10 w-full rounded-xl bg-[#F6ECD7]" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D5A34B]/40 bg-white/70 px-6 py-14 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF9ED] border border-[#D5A34B]/30 text-[#B88945]">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="mt-4 font-serif text-xl font-semibold text-[#2D1B10]">{title}</h3>
      <p className="mt-2 text-sm text-[#49301D]/75 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
