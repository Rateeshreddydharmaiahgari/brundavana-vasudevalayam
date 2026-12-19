import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Clock, Megaphone, Save, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTemple } from '@/context/TempleContext';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { TempleTiming, TimingPeriod } from '@/types/database';

const INITIAL_FORM = {
  title: '',
  period: 'morning' as TimingPeriod,
  start_time: '',
  end_time: '',
  days_applicable: 'Daily',
  description: '',
  is_temporary_override: false,
  effective_date: '',
  display_order: 1,
  is_published: true,
};

export default function TimingsModule() {
  const { refreshTempleData } = useTemple();
  const [timings, setTimings] = useState<TempleTiming[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  // Quick temporary timing announcement
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [publishingAnn, setPublishingAnn] = useState(false);

  const loadTimings = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('temple_timings')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) toast.error(error.message);
    else setTimings((data ?? []) as TempleTiming[]);
    setLoading(false);
  };

  useEffect(() => {
    loadTimings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      period: form.period,
      start_time: form.start_time.trim(),
      end_time: form.end_time.trim() || null,
      days_applicable: form.days_applicable.trim() || 'Daily',
      description: form.description.trim() || null,
      is_temporary_override: form.is_temporary_override,
      effective_date: form.effective_date || null,
      display_order: Number(form.display_order) || 0,
      is_published: form.is_published,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('temple_timings').update(payload).eq('id', editingId);
        if (error) throw error;
        await logAdminAction('update', 'temple_timings', editingId, { title: payload.title });
        toast.success('Temple timing updated!');
      } else {
        const { data, error } = await supabase
          .from('temple_timings')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        await logAdminAction('create', 'temple_timings', data.id, { title: payload.title });
        toast.success('New temple timing added!');
      }
      setEditingId(null);
      setForm(INITIAL_FORM);
      await loadTimings();
      await refreshTempleData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save timing.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (item: TempleTiming) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      period: item.period,
      start_time: item.start_time,
      end_time: item.end_time || '',
      days_applicable: item.days_applicable,
      description: item.description || '',
      is_temporary_override: item.is_temporary_override,
      effective_date: item.effective_date || '',
      display_order: item.display_order,
      is_published: item.is_published,
    });
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete timing "${title}"? This updates the public site immediately.`)) return;
    const { error } = await supabase.from('temple_timings').delete().eq('id', id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('delete', 'temple_timings', id, { title });
    toast.success('Timing removed.');
    await loadTimings();
    await refreshTempleData();
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annMessage.trim()) return;
    setPublishingAnn(true);
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title: annTitle.trim(),
        message: annMessage.trim(),
        category: 'Timings',
        is_pinned: true,
        is_published: true,
      })
      .select('id')
      .single();
    setPublishingAnn(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('create', 'announcements', data.id, { title: annTitle });
    toast.success('Temporary timing announcement published to top banner!');
    setAnnTitle('');
    setAnnMessage('');
    await refreshTempleData();
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <form onSubmit={handleSave} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[#2D1B10] flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#B88945]" />
              <span>{editingId ? 'Edit Temple Timing' : 'Add Temple Timing'}</span>
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(INITIAL_FORM);
                }}
                className="text-xs text-[#49301D] underline inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D1B10] mb-1">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Morning Suprabhatam & Darshanam"
              className="temple-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#2D1B10] mb-1">Period *</label>
              <select
                value={form.period}
                onChange={(e) => setForm({ ...form, period: e.target.value as TimingPeriod })}
                className="temple-input"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
                <option value="special">Special Darshan</option>
                <option value="holiday">Holiday Schedule</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2D1B10] mb-1">Sort Order</label>
              <input
                type="number"
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                className="temple-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#2D1B10] mb-1">Start Time *</label>
              <input
                type="text"
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                placeholder="06:00 AM"
                className="temple-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2D1B10] mb-1">End Time</label>
              <input
                type="text"
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                placeholder="12:00 PM"
                className="temple-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D1B10] mb-1">
              Days Applicable *
            </label>
            <input
              type="text"
              required
              value={form.days_applicable}
              onChange={(e) => setForm({ ...form, days_applicable: e.target.value })}
              placeholder="Daily / Saturdays & Ekadashi"
              className="temple-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2D1B10] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="temple-input"
            />
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              />
              <span>Published on Website</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_temporary_override}
                onChange={(e) => setForm({ ...form, is_temporary_override: e.target.checked })}
              />
              <span>Temporary Holiday Override</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{editingId ? 'Save Changes' : 'Add Temple Timing'}</span>
          </button>
        </form>

        {/* List + Quick Announcement */}
        <div className="lg:col-span-7 space-y-6">
          <div className="temple-card rounded-2xl p-6">
            <h3 className="font-serif text-xl font-bold text-[#2D1B10]">
              Current Temple Schedule ({timings.length})
            </h3>
            {loading ? (
              <LoadingSpinner />
            ) : (
              <div className="mt-4 space-y-3">
                {timings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[#2D1B10] text-sm">{item.title}</span>
                        <span className="rounded-full bg-[#49301D]/10 px-2 py-0.5 text-[10px] uppercase font-semibold text-[#49301D]">
                          {item.period}
                        </span>
                        {!item.is_published && (
                          <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                            Hidden
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#B88945]">
                        {item.start_time}
                        {item.end_time ? ` – ${item.end_time}` : ''} · {item.days_applicable}
                      </div>
                      {item.description && (
                        <p className="mt-1 text-xs text-[#49301D]/75">{item.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(item)}
                        className="rounded-lg border border-[#D5A34B]/35 p-2 text-[#49301D] hover:bg-[#D5A34B]/15 cursor-pointer"
                        aria-label="Edit timing"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.title)}
                        className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete timing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={handlePublishAnnouncement}
            className="temple-card rounded-2xl p-6 space-y-3"
          >
            <h3 className="font-serif text-lg font-bold text-[#2D1B10] flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#B88945]" />
              <span>Publish Temporary Timing Announcement</span>
            </h3>
            <p className="text-xs text-[#49301D]/75">
              Immediately pins a timing notice to the top navigation bar of the public website.
            </p>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="e.g., Special Ekadashi Extended Hours"
              className="temple-input"
            />
            <textarea
              rows={2}
              required
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              placeholder="Write the exact timing notice for devotees..."
              className="temple-input"
            />
            <button
              type="submit"
              disabled={publishingAnn}
              className="btn-primary-brown rounded-xl px-5 py-2.5 text-xs cursor-pointer"
            >
              {publishingAnn ? 'Publishing...' : 'Publish Pinned Notice'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
