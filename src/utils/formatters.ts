export function formatINR(amount: number): string {
  if (amount === 0) return 'Free / Complimentary';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatINRStrict(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Normalize an Indian 10-digit mobile number to E.164 (+91XXXXXXXXXX).
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  return null;
}

export function sanitizeText(input: string, maxLen = 500): string {
  return input.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function exportToCSV(filename: string, rows: Record<string, unknown>[]): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function resolveAssetUrl(
  url: string | null | undefined,
  fallback = '/images/hero-temple.jpg',
): string {
  const src = (url || fallback).trim();
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) return src;
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/$/, '')}/${src.replace(/^\//, '')}`;
}

export const BOOKING_STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  confirmed: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  completed: 'bg-blue-100 text-blue-900 border-blue-300',
  rejected: 'bg-red-100 text-red-900 border-red-300',
  cancelled: 'bg-stone-200 text-stone-700 border-stone-300',
  verified: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  paid: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  pay_at_temple: 'bg-amber-50 text-amber-800 border-amber-200',
  not_required: 'bg-stone-100 text-stone-700 border-stone-200',
  created: 'bg-amber-50 text-amber-800 border-amber-200',
  failed: 'bg-red-100 text-red-900 border-red-300',
  refunded: 'bg-purple-100 text-purple-900 border-purple-300',
};
