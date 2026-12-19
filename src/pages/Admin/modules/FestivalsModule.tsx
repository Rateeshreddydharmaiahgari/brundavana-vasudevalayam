import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Save, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { uploadTempleImage } from '@/services/templeService';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { Festival, TempleEvent } from '@/types/database';
import { formatDate, getTodayISO, resolveAssetUrl, slugify } from '@/utils/formatters';

const EMPTY_FESTIVAL = {
  title: '',
  slug: '',
  description: '',
  start_date: getTodayISO(),
  end_date: '',
  timings: '',
  special_pooja_info: '',
  participation_info: '',
  image_url: '/images/festival-deepotsavam.jpg',
  status: 'upcoming' as 'upcoming' | 'ongoing' | 'completed',
  is_featured: true,
  is_published: true,
};

const EMPTY_EVENT = {
  title: '',
  description: '',
  event_date: getTodayISO(),
  event_timings: '',
  location: 'Main Temple Mandapam',
  special_pooja_info: '',
  registration_required: false,
  registration_info: '',
  image_url: '/images/about-temple.jpg',
  status: 'upcoming' as 'upcoming' | 'completed' | 'cancelled',
  is_published: true,
};

export default function FestivalsModule() {
  const [subTab, setSubTab] = useState<'festivals' | 'events'>('festivals');
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [events, setEvents] = useState<TempleEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [editFestId, setEditFestId] = useState<string | null>(null);
  const [festForm, setFestForm] = useState(EMPTY_FESTIVAL);

  const [editEventId, setEditEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState(EMPTY_EVENT);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    const [fRes, eRes] = await Promise.all([
      supabase.from('festivals').select('*').order('start_date', { ascending: false }),
      supabase.from('events').select('*').order('event_date', { ascending: false }),
    ]);
    if (fRes.error) toast.error(fRes.error.message);
    else setFestivals((fRes.data ?? []) as Festival[]);
    if (eRes.error) toast.error(eRes.error.message);
    else setEvents((eRes.data ?? []) as TempleEvent[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'festival' | 'event') => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadTempleImage(file, target === 'festival' ? 'festivals' : 'events');
      if (target === 'festival') setFestForm((p) => ({ ...p, image_url: publicUrl }));
      else setEventForm((p) => ({ ...p, image_url: publicUrl }));
      toast.success('Photograph uploaded!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const saveFestival = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: festForm.title.trim(),
      slug: festForm.slug.trim() || `${slugify(festForm.title)}-${Date.now().toString(36)}`,
      description: festForm.description.trim(),
      start_date: festForm.start_date,
      end_date: festForm.end_date || null,
      timings: festForm.timings.trim() || null,
      special_pooja_info: festForm.special_pooja_info.trim() || null,
      participation_info: festForm.participation_info.trim() || null,
      image_url: festForm.image_url.trim() || null,
      status: festForm.status,
      is_featured: festForm.is_featured,
      is_published: festForm.is_published,
    };

    try {
      if (editFestId) {
        const { error } = await supabase.from('festivals').update(payload).eq('id', editFestId);
        if (error) throw error;
        await logAdminAction('update', 'festivals', editFestId, { title: payload.title });
        toast.success('Festival updated!');
      } else {
        const { data, error } = await supabase.from('festivals').insert(payload).select('id').single();
        if (error) throw error;
        await logAdminAction('create', 'festivals', data.id, { title: payload.title });
        toast.success('Festival created!');
      }
      setEditFestId(null);
      setFestForm(EMPTY_FESTIVAL);
      await loadAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save festival.');
    } finally {
      setSaving(false);
    }
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      title: eventForm.title.trim(),
      description: eventForm.description.trim(),
      event_date: eventForm.event_date,
      event_timings: eventForm.event_timings.trim() || null,
      location: eventForm.location.trim() || null,
      special_pooja_info: eventForm.special_pooja_info.trim() || null,
      registration_required: eventForm.registration_required,
      registration_info: eventForm.registration_info.trim() || null,
      image_url: eventForm.image_url.trim() || null,
      status: eventForm.status,
      is_published: eventForm.is_published,
    };

    try {
      if (editEventId) {
        const { error } = await supabase.from('events').update(payload).eq('id', editEventId);
        if (error) throw error;
        await logAdminAction('update', 'events', editEventId, { title: payload.title });
        toast.success('Event updated!');
      } else {
        const { data, error } = await supabase.from('events').insert(payload).select('id').single();
        if (error) throw error;
        await logAdminAction('create', 'events', data.id, { title: payload.title });
        toast.success('Event created!');
      }
      setEditEventId(null);
      setEventForm(EMPTY_EVENT);
      await loadAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const deleteFestival = async (item: Festival) => {
    if (!window.confirm(`Delete festival "${item.title}"?`)) return;
    const { error } = await supabase.from('festivals').delete().eq('id', item.id);
    if (error) return toast.error(error.message);
    await logAdminAction('delete', 'festivals', item.id, { title: item.title });
    toast.success('Festival deleted.');
    await loadAll();
  };

  const deleteEvent = async (item: TempleEvent) => {
    if (!window.confirm(`Delete event "${item.title}"?`)) return;
    const { error } = await supabase.from('events').delete().eq('id', item.id);
    if (error) return toast.error(error.message);
    await logAdminAction('delete', 'events', item.id, { title: item.title });
    toast.success('Event deleted.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl bg-white border border-[#D5A34B]/30 p-1">
        <button
          type="button"
          onClick={() => setSubTab('festivals')}
          className={`rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer ${
            subTab === 'festivals' ? 'bg-[#49301D] text-[#FFF9ED]' : 'text-[#49301D]'
          }`}
        >
          Major Festivals ({festivals.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('events')}
          className={`rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer ${
            subTab === 'events' ? 'bg-[#49301D] text-[#FFF9ED]' : 'text-[#49301D]'
          }`}
        >
          Devotional Events ({events.length})
        </button>
      </div>

      {subTab === 'festivals' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={saveFestival} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
                {editFestId ? 'Edit Festival' : 'Create Festival'}
              </h2>
              {editFestId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditFestId(null);
                    setFestForm(EMPTY_FESTIVAL);
                  }}
                  className="text-xs underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Festival Title *</label>
              <input
                type="text"
                required
                value={festForm.title}
                onChange={(e) => setFestForm({ ...festForm, title: e.target.value })}
                className="temple-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={festForm.start_date}
                  onChange={(e) => setFestForm({ ...festForm, start_date: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">End Date</label>
                <input
                  type="date"
                  value={festForm.end_date}
                  onChange={(e) => setFestForm({ ...festForm, end_date: e.target.value })}
                  className="temple-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Timings</label>
                <input
                  type="text"
                  value={festForm.timings}
                  onChange={(e) => setFestForm({ ...festForm, timings: e.target.value })}
                  placeholder="05:00 AM – 09:00 PM"
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={festForm.status}
                  onChange={(e) =>
                    setFestForm({
                      ...festForm,
                      status: e.target.value as 'upcoming' | 'ongoing' | 'completed',
                    })
                  }
                  className="temple-input"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed (Archive)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={festForm.description}
                onChange={(e) => setFestForm({ ...festForm, description: e.target.value })}
                className="temple-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Special Pooja Info</label>
              <input
                type="text"
                value={festForm.special_pooja_info}
                onChange={(e) => setFestForm({ ...festForm, special_pooja_info: e.target.value })}
                className="temple-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Participation / Registration Info</label>
              <input
                type="text"
                value={festForm.participation_info}
                onChange={(e) => setFestForm({ ...festForm, participation_info: e.target.value })}
                className="temple-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Festival Image</label>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={festForm.image_url}
                  onChange={(e) => setFestForm({ ...festForm, image_url: e.target.value })}
                  className="temple-input"
                />
                <label className="shrink-0 btn-outline-gold rounded-xl px-3 py-2.5 text-xs inline-flex items-center gap-1 cursor-pointer">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, 'festival')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={festForm.is_published}
                  onChange={(e) => setFestForm({ ...festForm, is_published: e.target.checked })}
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={festForm.is_featured}
                  onChange={(e) => setFestForm({ ...festForm, is_featured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {editFestId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{editFestId ? 'Save Festival' : 'Publish Festival'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 temple-card rounded-2xl p-6">
            <h3 className="font-serif text-xl font-bold text-[#2D1B10] mb-4">All Festivals</h3>
            {loading ? (
              <LoadingSpinner />
            ) : (
              <div className="space-y-3">
                {festivals.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveAssetUrl(f.image_url, '/images/festival-deepotsavam.jpg')}
                        alt={f.title}
                        className="h-14 w-14 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-serif font-bold text-[#2D1B10] truncate">{f.title}</div>
                        <div className="text-xs text-[#B88945] font-medium">
                          {formatDate(f.start_date)} · {f.status.toUpperCase()}
                          {!f.is_published ? ' · DRAFT' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditFestId(f.id);
                          setFestForm({
                            title: f.title,
                            slug: f.slug,
                            description: f.description,
                            start_date: f.start_date,
                            end_date: f.end_date || '',
                            timings: f.timings || '',
                            special_pooja_info: f.special_pooja_info || '',
                            participation_info: f.participation_info || '',
                            image_url: f.image_url || '/images/festival-deepotsavam.jpg',
                            status: f.status,
                            is_featured: f.is_featured,
                            is_published: f.is_published,
                          });
                        }}
                        className="rounded-lg border border-[#D5A34B]/35 p-2 text-[#49301D] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFestival(f)}
                        className="rounded-lg border border-red-200 p-2 text-red-700 cursor-pointer"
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={saveEvent} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
                {editEventId ? 'Edit Event' : 'Add Temple Event'}
              </h2>
              {editEventId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditEventId(null);
                    setEventForm(EMPTY_EVENT);
                  }}
                  className="text-xs underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Event Title *</label>
              <input
                type="text"
                required
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                className="temple-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Event Date *</label>
                <input
                  type="date"
                  required
                  value={eventForm.event_date}
                  onChange={(e) => setEventForm({ ...eventForm, event_date: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={eventForm.status}
                  onChange={(e) =>
                    setEventForm({
                      ...eventForm,
                      status: e.target.value as 'upcoming' | 'completed' | 'cancelled',
                    })
                  }
                  className="temple-input"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Timings</label>
                <input
                  type="text"
                  value={eventForm.event_timings}
                  onChange={(e) => setEventForm({ ...eventForm, event_timings: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Location</label>
                <input
                  type="text"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  className="temple-input"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                className="temple-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Registration Info</label>
              <input
                type="text"
                value={eventForm.registration_info}
                onChange={(e) => setEventForm({ ...eventForm, registration_info: e.target.value })}
                className="temple-input"
              />
            </div>
            <div className="flex gap-4 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eventForm.is_published}
                  onChange={(e) => setEventForm({ ...eventForm, is_published: e.target.checked })}
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eventForm.registration_required}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, registration_required: e.target.checked })
                  }
                />
                <span>Registration Required</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {editEventId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              <span>{editEventId ? 'Save Event' : 'Create Event'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 temple-card rounded-2xl p-6">
            <h3 className="font-serif text-xl font-bold text-[#2D1B10] mb-4">All Events</h3>
            <div className="space-y-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-serif font-bold text-[#2D1B10]">{ev.title}</div>
                    <div className="text-xs text-[#B88945]">
                      {formatDate(ev.event_date)} · {ev.event_timings || 'TBD'} ·{' '}
                      {ev.status.toUpperCase()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditEventId(ev.id);
                        setEventForm({
                          title: ev.title,
                          description: ev.description,
                          event_date: ev.event_date,
                          event_timings: ev.event_timings || '',
                          location: ev.location || '',
                          special_pooja_info: ev.special_pooja_info || '',
                          registration_required: ev.registration_required,
                          registration_info: ev.registration_info || '',
                          image_url: ev.image_url || '/images/about-temple.jpg',
                          status: ev.status,
                          is_published: ev.is_published,
                        });
                      }}
                      className="rounded-lg border border-[#D5A34B]/35 p-2 text-[#49301D] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteEvent(ev)}
                      className="rounded-lg border border-red-200 p-2 text-red-700 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
