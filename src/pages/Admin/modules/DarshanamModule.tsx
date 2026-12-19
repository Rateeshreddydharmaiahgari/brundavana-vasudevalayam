import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Save, X, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { DarshanamCategory } from '@/types/database';
import { formatINR, slugify } from '@/utils/formatters';

const EMPTY_FORM = {
  name: '',
  slug: '',
  description: '',
  contribution_amount: 0,
  timings: '',
  booking_instructions: '',
  daily_limit: 100,
  is_vip: false,
  is_active: true,
  image_url: '/images/temple-darshanam.jpg',
  display_order: 1,
};

export default function DarshanamModule() {
  const [items, setItems] = useState<DarshanamCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('darshanam_categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) toast.error(error.message);
    else setItems((data ?? []) as DarshanamCategory[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      description: form.description.trim(),
      contribution_amount: Math.max(0, Number(form.contribution_amount) || 0),
      timings: form.timings.trim(),
      booking_instructions: form.booking_instructions.trim() || null,
      daily_limit: Math.max(1, Number(form.daily_limit) || 1),
      is_vip: form.is_vip,
      is_active: form.is_active,
      image_url: form.image_url.trim() || null,
      display_order: Number(form.display_order) || 0,
    };

    try {
      if (editingId) {
        const { error } = await supabase
          .from('darshanam_categories')
          .update(payload)
          .eq('id', editingId);
        if (error) throw error;
        await logAdminAction('update', 'darshanam_categories', editingId, {
          name: payload.name,
          is_active: payload.is_active,
        });
        toast.success('Darshanam category updated!');
      } else {
        const { data, error } = await supabase
          .from('darshanam_categories')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        await logAdminAction('create', 'darshanam_categories', data.id, { name: payload.name });
        toast.success('Darshanam category added!');
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Unable to save Darshanam category.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: DarshanamCategory) => {
    const nextState = !item.is_active;
    if (item.is_vip && nextState) {
      const ok = window.confirm(
        'Confirm: Enable VIP Darshanam on the public website? Only enable if officially approved and offered by the temple.',
      );
      if (!ok) return;
    }
    const { error } = await supabase
      .from('darshanam_categories')
      .update({ is_active: nextState })
      .eq('id', item.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('toggle_active', 'darshanam_categories', item.id, {
      name: item.name,
      is_active: nextState,
    });
    toast.success(`${item.name} ${nextState ? 'enabled' : 'disabled'}.`);
    await load();
  };

  const handleDelete = async (item: DarshanamCategory) => {
    if (!window.confirm(`Delete "${item.name}"? Existing bookings referencing it prevent deletion.`))
      return;
    const { error } = await supabase.from('darshanam_categories').delete().eq('id', item.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('delete', 'darshanam_categories', item.id, { name: item.name });
    toast.success('Category deleted.');
    await load();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
            {editingId ? 'Edit Darshanam Category' : 'Add Darshanam Category'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
              className="text-xs underline inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Category Name *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Special Darshanam"
            className="temple-input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Contribution (INR) *</label>
            <input
              type="number"
              min={0}
              required
              value={form.contribution_amount}
              onChange={(e) => setForm({ ...form, contribution_amount: Number(e.target.value) })}
              className="temple-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Daily Booking Limit *</label>
            <input
              type="number"
              min={1}
              required
              value={form.daily_limit}
              onChange={(e) => setForm({ ...form, daily_limit: Number(e.target.value) })}
              className="temple-input"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Available Timings *</label>
          <input
            type="text"
            required
            value={form.timings}
            onChange={(e) => setForm({ ...form, timings: e.target.value })}
            placeholder="Morning: 07:00 AM – 12:00 PM"
            className="temple-input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Description *</label>
          <textarea
            rows={2}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="temple-input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Booking Instructions</label>
          <textarea
            rows={2}
            value={form.booking_instructions}
            onChange={(e) => setForm({ ...form, booking_instructions: e.target.value })}
            className="temple-input"
          />
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            <span>Enabled on Public Website</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_vip}
              onChange={(e) => setForm({ ...form, is_vip: e.target.checked })}
            />
            <span>VIP Protocol Category</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{editingId ? 'Update Category' : 'Add Category'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 temple-card rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="font-serif text-xl font-bold text-[#2D1B10]">
              Configured Darshanam Categories
            </h3>
            <p className="text-xs text-[#49301D]/70 mt-0.5">
              Disabled categories (such as VIP Darshanam by default) are hidden by RLS from public
              visitors.
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif text-lg font-bold text-[#2D1B10]">{item.name}</span>
                    <span className="rounded-full bg-white border border-[#D5A34B]/40 px-2.5 py-0.5 text-xs font-semibold text-[#49301D]">
                      {formatINR(Number(item.contribution_amount))}
                    </span>
                    {item.is_vip && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        <ShieldAlert className="h-3 w-3" /> VIP
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                        item.is_active
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {item.is_active ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="text-xs text-[#49301D]/80">
                    {item.timings} · Daily Limit: <strong>{item.daily_limit}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(item)}
                    className="btn-outline-gold rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                  >
                    {item.is_active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setForm({
                        name: item.name,
                        slug: item.slug,
                        description: item.description,
                        contribution_amount: Number(item.contribution_amount),
                        timings: item.timings,
                        booking_instructions: item.booking_instructions || '',
                        daily_limit: item.daily_limit,
                        is_vip: item.is_vip,
                        is_active: item.is_active,
                        image_url: item.image_url || '/images/temple-darshanam.jpg',
                        display_order: item.display_order,
                      });
                    }}
                    className="rounded-lg border border-[#D5A34B]/35 p-2 text-[#49301D] cursor-pointer"
                    aria-label="Edit category"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-red-200 p-2 text-red-700 cursor-pointer"
                    aria-label="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
