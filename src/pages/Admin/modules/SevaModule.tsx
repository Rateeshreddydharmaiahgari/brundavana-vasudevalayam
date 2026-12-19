import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Save, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { uploadTempleImage } from '@/services/templeService';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { SevaService } from '@/types/database';
import { formatINR, resolveAssetUrl, slugify } from '@/utils/formatters';

const EMPTY_SEVA = {
  name: '',
  slug: '',
  short_description: '',
  full_description: '',
  contribution_amount: 101,
  duration: '',
  timings: '',
  prasadam_details: '',
  image_url: '/images/seva-pooja.jpg',
  is_featured: false,
  is_active: true,
  display_order: 1,
};

export default function SevaModule() {
  const [sevas, setSevas] = useState<SevaService[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_SEVA);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadSevas = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('seva_services')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) toast.error(error.message);
    else setSevas((data ?? []) as SevaService[]);
    setLoading(false);
  };

  useEffect(() => {
    loadSevas();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadTempleImage(file, 'sevas');
      setForm((prev) => ({ ...prev, image_url: publicUrl }));
      toast.success('Seva image uploaded to Supabase Storage!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      short_description: form.short_description.trim(),
      full_description: form.full_description.trim() || form.short_description.trim(),
      contribution_amount: Math.max(0, Number(form.contribution_amount) || 0),
      duration: form.duration.trim() || null,
      timings: form.timings.trim() || null,
      prasadam_details: form.prasadam_details.trim() || null,
      image_url: form.image_url.trim() || null,
      is_featured: form.is_featured,
      is_active: form.is_active,
      display_order: Number(form.display_order) || 0,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('seva_services').update(payload).eq('id', editingId);
        if (error) throw error;
        await logAdminAction('update', 'seva_services', editingId, {
          name: payload.name,
          amount: payload.contribution_amount,
        });
        toast.success('Seva service updated!');
      } else {
        const { data, error } = await supabase
          .from('seva_services')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        await logAdminAction('create', 'seva_services', data.id, { name: payload.name });
        toast.success('New Seva service added!');
      }
      setEditingId(null);
      setForm(EMPTY_SEVA);
      await loadSevas();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Could not save Seva.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: SevaService) => {
    const { error } = await supabase
      .from('seva_services')
      .update({ is_active: !item.is_active })
      .eq('id', item.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('toggle_active', 'seva_services', item.id, {
      name: item.name,
      is_active: !item.is_active,
    });
    toast.success(`${item.name} ${!item.is_active ? 'activated' : 'deactivated'}.`);
    await loadSevas();
  };

  const handleDelete = async (item: SevaService) => {
    if (!window.confirm(`Delete Seva "${item.name}"?`)) return;
    const { error } = await supabase.from('seva_services').delete().eq('id', item.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await logAdminAction('delete', 'seva_services', item.id, { name: item.name });
    toast.success('Seva service deleted.');
    await loadSevas();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
            {editingId ? 'Edit Seva Service' : 'Add New Seva Service'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_SEVA);
              }}
              className="text-xs underline inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Seva Name *</label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Sahasranama Archana"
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
            <label className="block text-xs font-semibold mb-1">Sort Order</label>
            <input
              type="number"
              value={form.display_order}
              onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
              className="temple-input"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Short Description *</label>
          <textarea
            rows={2}
            required
            value={form.short_description}
            onChange={(e) => setForm({ ...form, short_description: e.target.value })}
            className="temple-input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Full Details</label>
          <textarea
            rows={3}
            value={form.full_description}
            onChange={(e) => setForm({ ...form, full_description: e.target.value })}
            className="temple-input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Duration</label>
            <input
              type="text"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              placeholder="30 minutes"
              className="temple-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Timings</label>
            <input
              type="text"
              value={form.timings}
              onChange={(e) => setForm({ ...form, timings: e.target.value })}
              placeholder="Morning & Evening"
              className="temple-input"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Prasadam Details</label>
          <input
            type="text"
            value={form.prasadam_details}
            onChange={(e) => setForm({ ...form, prasadam_details: e.target.value })}
            className="temple-input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Seva Image</label>
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="/images/seva-pooja.jpg or Storage URL"
              className="temple-input"
            />
            <label className="shrink-0 btn-outline-gold rounded-xl px-3 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>Upload</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            <span>Active</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            />
            <span>Featured on Homepage</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{editingId ? 'Save Seva Changes' : 'Create Seva Service'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 temple-card rounded-2xl p-6">
        <h3 className="font-serif text-xl font-bold text-[#2D1B10] mb-4">
          All Seva Services ({sevas.length})
        </h3>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="space-y-4">
            {sevas.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={resolveAssetUrl(item.image_url, '/images/seva-pooja.jpg')}
                    alt={item.name}
                    className="h-14 w-14 rounded-xl object-cover border border-[#D5A34B]/30 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-serif text-lg font-bold text-[#2D1B10]">
                        {item.name}
                      </span>
                      <span className="rounded-full bg-[#49301D] px-2.5 py-0.5 text-xs font-semibold text-[#D5A34B]">
                        {formatINR(Number(item.contribution_amount))}
                      </span>
                      {item.is_featured && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                          Featured
                        </span>
                      )}
                      {!item.is_active && (
                        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#49301D]/75 truncate mt-0.5">
                      {item.short_description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleActive(item)}
                    className="btn-outline-gold rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                  >
                    {item.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setForm({
                        name: item.name,
                        slug: item.slug,
                        short_description: item.short_description,
                        full_description: item.full_description,
                        contribution_amount: Number(item.contribution_amount),
                        duration: item.duration || '',
                        timings: item.timings || '',
                        prasadam_details: item.prasadam_details || '',
                        image_url: item.image_url || '/images/seva-pooja.jpg',
                        is_featured: item.is_featured,
                        is_active: item.is_active,
                        display_order: item.display_order,
                      });
                    }}
                    className="rounded-lg border border-[#D5A34B]/35 p-2 text-[#49301D] cursor-pointer"
                    aria-label="Edit Seva"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded-lg border border-red-200 p-2 text-red-700 cursor-pointer"
                    aria-label="Delete Seva"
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
