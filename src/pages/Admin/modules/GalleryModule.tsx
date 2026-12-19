import { useEffect, useState } from 'react';
import { Upload, Plus, Pencil, Trash2, Save, X, Loader2, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { uploadTempleImage } from '@/services/templeService';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { GalleryCategory, GalleryItem } from '@/types/database';
import { resolveAssetUrl } from '@/utils/formatters';

const EMPTY_GALLERY = {
  title: '',
  description: '',
  category: 'Temple' as GalleryCategory,
  media_type: 'image' as 'image' | 'video',
  media_url: '',
  thumbnail_url: '',
  storage_path: '',
  is_featured: false,
  is_published: true,
  display_order: 1,
};

export default function GalleryModule() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_GALLERY);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadGallery = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('gallery')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data ?? []) as GalleryItem[]);
    setLoading(false);
  };

  useEffect(() => {
    loadGallery();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl, storagePath } = await uploadTempleImage(file, 'gallery');
      setForm((prev) => ({
        ...prev,
        media_type: 'image',
        media_url: publicUrl,
        thumbnail_url: publicUrl,
        storage_path: storagePath,
      }));
      toast.success('Image uploaded to Supabase Storage!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.media_url.trim()) {
      toast.error('Please upload an image or provide a media URL.');
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      category: form.category,
      media_type: form.media_type,
      media_url: form.media_url.trim(),
      thumbnail_url: form.thumbnail_url.trim() || form.media_url.trim(),
      storage_path: form.storage_path || null,
      is_featured: form.is_featured,
      is_published: form.is_published,
      display_order: Number(form.display_order) || 0,
    };

    try {
      if (editingId) {
        const { error } = await supabase.from('gallery').update(payload).eq('id', editingId);
        if (error) throw error;
        await logAdminAction('update', 'gallery', editingId, { title: payload.title });
        toast.success('Gallery item updated!');
      } else {
        const { data, error } = await supabase.from('gallery').insert(payload).select('id').single();
        if (error) throw error;
        await logAdminAction('create', 'gallery', data.id, { title: payload.title });
        toast.success('Added to temple gallery!');
      }
      setEditingId(null);
      setForm(EMPTY_GALLERY);
      await loadGallery();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save gallery item.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item: GalleryItem) => {
    const { error } = await supabase
      .from('gallery')
      .update({ is_published: !item.is_published })
      .eq('id', item.id);
    if (error) return toast.error(error.message);
    await logAdminAction('toggle_publish', 'gallery', item.id, { is_published: !item.is_published });
    toast.success(item.is_published ? 'Hidden from public gallery.' : 'Published to gallery.');
    await loadGallery();
  };

  const handleDelete = async (item: GalleryItem) => {
    if (!window.confirm(`Delete "${item.title}" from gallery?`)) return;
    if (item.storage_path) {
      await supabase.storage.from('temple-media').remove([item.storage_path]);
    }
    const { error } = await supabase.from('gallery').delete().eq('id', item.id);
    if (error) return toast.error(error.message);
    await logAdminAction('delete', 'gallery', item.id, { title: item.title });
    toast.success('Gallery item deleted.');
    await loadGallery();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleSave} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
            {editingId ? 'Edit Gallery Item' : 'Upload to Temple Gallery'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_GALLERY);
              }}
              className="text-xs underline inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Title *</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Morning Deeparadhana"
            className="temple-input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as GalleryCategory })}
              className="temple-input"
            >
              <option value="Temple">Temple</option>
              <option value="Festivals">Festivals</option>
              <option value="Pooja">Pooja</option>
              <option value="Devotional Events">Devotional Events</option>
              <option value="Videos">Videos</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Media Type</label>
            <select
              value={form.media_type}
              onChange={(e) =>
                setForm({ ...form, media_type: e.target.value as 'image' | 'video' })
              }
              className="temple-input"
            >
              <option value="image">Photograph</option>
              <option value="video">Video Embed URL</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            {form.media_type === 'image' ? 'Upload Photograph (Supabase Storage)' : 'Video Embed URL'}
          </label>
          {form.media_type === 'image' && (
            <label className="mb-2 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D5A34B]/50 bg-[#FFF9ED] p-5 text-center cursor-pointer hover:bg-[#D5A34B]/10 transition">
              {uploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-[#B88945]" />
              ) : (
                <Upload className="h-6 w-6 text-[#B88945]" />
              )}
              <span className="mt-2 text-xs font-medium text-[#49301D]">
                {uploading ? 'Uploading to Supabase Storage...' : 'Click to upload JPG/PNG/WebP (max 5 MB)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          )}
          <input
            type="text"
            required
            value={form.media_url}
            onChange={(e) => setForm({ ...form, media_url: e.target.value })}
            placeholder={
              form.media_type === 'image'
                ? 'Image URL (auto-filled after upload)'
                : 'https://www.youtube.com/embed/...'
            }
            className="temple-input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="temple-input"
          />
        </div>

        <div className="flex gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
            />
            <span>Published</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
            />
            <span>Featured</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{editingId ? 'Save Changes' : 'Add Gallery Item'}</span>
        </button>
      </form>

      <div className="lg:col-span-7 temple-card rounded-2xl p-6">
        <h3 className="font-serif text-xl font-bold text-[#2D1B10] mb-4">
          Gallery Items ({items.length})
        </h3>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 overflow-hidden flex flex-col"
              >
                <div className="relative h-36 bg-[#2D1B10]">
                  <img
                    src={resolveAssetUrl(item.thumbnail_url || item.media_url, '/images/hero-temple.jpg')}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-2 left-2 rounded-full bg-[#2D1B10]/85 px-2.5 py-0.5 text-[10px] font-semibold text-[#D5A34B]">
                    {item.category}
                  </span>
                  {!item.is_published && (
                    <span className="absolute top-2 right-2 rounded-full bg-stone-800/90 px-2 py-0.5 text-[10px] text-white">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="font-serif font-bold text-sm text-[#2D1B10]">{item.title}</div>
                    {item.description && (
                      <p className="text-xs text-[#49301D]/70 line-clamp-2 mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePublish(item)}
                      title={item.is_published ? 'Unpublish' : 'Publish'}
                      className="rounded-lg border border-[#D5A34B]/35 p-1.5 text-[#49301D] cursor-pointer"
                    >
                      {item.is_published ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setForm({
                          title: item.title,
                          description: item.description || '',
                          category: item.category,
                          media_type: item.media_type,
                          media_url: item.media_url,
                          thumbnail_url: item.thumbnail_url || '',
                          storage_path: item.storage_path || '',
                          is_featured: item.is_featured,
                          is_published: item.is_published,
                          display_order: item.display_order,
                        });
                      }}
                      className="rounded-lg border border-[#D5A34B]/35 p-1.5 text-[#49301D] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
