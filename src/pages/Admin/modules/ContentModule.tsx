import { useEffect, useState } from 'react';
import { Save, Loader2, Trash2, Plus, Mail, Megaphone, FileEdit } from 'lucide-react';
import toast from 'react-hot-toast';
import { supabase } from '@/lib/supabase';
import { useTemple } from '@/context/TempleContext';
import { logAdminAction } from '@/services/auditService';
import { LoadingSpinner } from '@/components/common/LoadingState';
import type { Announcement, ContactMessage, TempleSettings } from '@/types/database';
import { formatDateTime } from '@/utils/formatters';

export default function ContentModule() {
  const { settings, refreshTempleData } = useTemple();
  const [subTab, setSubTab] = useState<'website' | 'announcements' | 'messages'>('website');

  const [form, setForm] = useState<TempleSettings | null>(settings);
  const [saving, setSaving] = useState(false);

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newAnn, setNewAnn] = useState({
    title: '',
    message: '',
    category: 'General' as Announcement['category'],
    is_pinned: false,
  });

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingAux, setLoadingAux] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const loadAux = async () => {
    setLoadingAux(true);
    const [annRes, msgRes] = await Promise.all([
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
    ]);
    if (!annRes.error) setAnnouncements((annRes.data ?? []) as Announcement[]);
    if (!msgRes.error) setMessages((msgRes.data ?? []) as ContactMessage[]);
    setLoadingAux(false);
  };

  useEffect(() => {
    loadAux();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    const { error } = await supabase
      .from('temple_settings')
      .update({
        temple_name: form.temple_name.trim(),
        subtitle: form.subtitle,
        hero_heading: form.hero_heading,
        hero_subheading: form.hero_subheading,
        hero_welcome_message: form.hero_welcome_message,
        hero_image_url: form.hero_image_url,
        about_intro: form.about_intro,
        about_history: form.about_history,
        about_significance: form.about_significance,
        about_mission: form.about_mission,
        about_vision: form.about_vision,
        about_image_url: form.about_image_url,
        address: form.address,
        city_state: form.city_state,
        phone: form.phone,
        secondary_phone: form.secondary_phone,
        email: form.email,
        google_maps_embed_url: form.google_maps_embed_url,
        google_maps_link: form.google_maps_link,
        social_links: form.social_links,
        donation_note: form.donation_note,
        tax_exemption_verified: form.tax_exemption_verified,
        tax_exemption_notice: form.tax_exemption_notice,
        payment_mobile_number: form.payment_mobile_number.trim() || '8790258615',
        payment_upi_id: form.payment_upi_id?.trim() || '',
        payment_account_name: form.payment_account_name.trim() || form.temple_name.trim(),
        payment_instructions: form.payment_instructions.trim(),
      })
      .eq('id', 1);
    setSaving(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    await logAdminAction('update', 'temple_settings', '1', { temple_name: form.temple_name });
    await refreshTempleData();
    toast.success('Website content saved & published live!');
  };

  const addAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data, error } = await supabase
      .from('announcements')
      .insert({ ...newAnn, is_published: true })
      .select('id')
      .single();
    if (error) return toast.error(error.message);
    await logAdminAction('create', 'announcements', data.id, { title: newAnn.title });
    setNewAnn({ title: '', message: '', category: 'General', is_pinned: false });
    toast.success('Announcement published!');
    await loadAux();
    await refreshTempleData();
  };

  const deleteAnnouncement = async (id: string) => {
    if (!window.confirm('Delete this announcement?')) return;
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) return toast.error(error.message);
    await logAdminAction('delete', 'announcements', id);
    await loadAux();
    await refreshTempleData();
  };

  const updateMessageStatus = async (id: string, status: ContactMessage['status']) => {
    const { error } = await supabase.from('contact_messages').update({ status }).eq('id', id);
    if (error) return toast.error(error.message);
    await loadAux();
    toast.success(`Inquiry marked ${status}.`);
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-white border border-[#D5A34B]/30 p-1">
        {[
          { key: 'website', label: 'Website Pages & Contact', icon: FileEdit },
          { key: 'announcements', label: `Announcements (${announcements.length})`, icon: Megaphone },
          { key: 'messages', label: `Contact Inquiries (${messages.length})`, icon: Mail },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key as typeof subTab)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                subTab === t.key ? 'bg-[#49301D] text-[#FFF9ED]' : 'text-[#49301D]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'website' && form && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          {/* Homepage Section */}
          <div className="temple-card rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#2D1B10]">Homepage & Brand</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Temple Name</label>
                <input
                  type="text"
                  value={form.temple_name}
                  onChange={(e) => setForm({ ...form, temple_name: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Hero Main Heading</label>
                <input
                  type="text"
                  value={form.hero_heading}
                  onChange={(e) => setForm({ ...form, hero_heading: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">Hero Welcome Message</label>
                <textarea
                  rows={3}
                  value={form.hero_welcome_message}
                  onChange={(e) => setForm({ ...form, hero_welcome_message: e.target.value })}
                  className="temple-input"
                />
              </div>
            </div>
          </div>

          {/* About Content */}
          <div className="temple-card rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#2D1B10]">About Temple Content</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Temple Introduction</label>
                <textarea
                  rows={3}
                  value={form.about_intro}
                  onChange={(e) => setForm({ ...form, about_intro: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Verified Temple History</label>
                <textarea
                  rows={3}
                  value={form.about_history}
                  onChange={(e) => setForm({ ...form, about_history: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Spiritual Significance</label>
                <textarea
                  rows={3}
                  value={form.about_significance}
                  onChange={(e) => setForm({ ...form, about_significance: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Temple Mission</label>
                  <textarea
                    rows={3}
                    value={form.about_mission}
                    onChange={(e) => setForm({ ...form, about_mission: e.target.value })}
                    className="temple-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Temple Vision</label>
                  <textarea
                    rows={3}
                    value={form.about_vision}
                    onChange={(e) => setForm({ ...form, about_vision: e.target.value })}
                    className="temple-input"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Contact & Social */}
          <div className="temple-card rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
              Contact, Maps & Social Links
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Street Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">City, State, PIN</label>
                <input
                  type="text"
                  value={form.city_state || ''}
                  onChange={(e) => setForm({ ...form, city_state: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Primary Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Official Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Google Maps Embed URL (iframe src)
                </label>
                <input
                  type="url"
                  value={form.google_maps_embed_url || ''}
                  onChange={(e) => setForm({ ...form, google_maps_embed_url: e.target.value })}
                  placeholder="https://www.google.com/maps/embed?pb=..."
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Google Maps Direct Link</label>
                <input
                  type="url"
                  value={form.google_maps_link || ''}
                  onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })}
                  placeholder="https://maps.google.com/..."
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Instagram URL</label>
                <input
                  type="url"
                  value={form.social_links?.instagram || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      social_links: { ...form.social_links, instagram: e.target.value },
                    })
                  }
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">YouTube URL</label>
                <input
                  type="url"
                  value={form.social_links?.youtube || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      social_links: { ...form.social_links, youtube: e.target.value },
                    })
                  }
                  className="temple-input"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1">
                  Tax / Donation Transparency Notice
                </label>
                <textarea
                  rows={2}
                  value={form.tax_exemption_notice}
                  onChange={(e) => setForm({ ...form, tax_exemption_notice: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Payment Mobile Number (PhonePe / GPay / Paytm)
                </label>
                <input
                  type="text"
                  value={form.payment_mobile_number || '8790258615'}
                  onChange={(e) => setForm({ ...form, payment_mobile_number: e.target.value })}
                  className="temple-input font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Payment Payee Name
                </label>
                <input
                  type="text"
                  value={form.payment_account_name || ''}
                  onChange={(e) => setForm({ ...form, payment_account_name: e.target.value })}
                  className="temple-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Official UPI ID (Optional)
                </label>
                <input
                  type="text"
                  value={form.payment_upi_id || ''}
                  onChange={(e) => setForm({ ...form, payment_upi_id: e.target.value })}
                  placeholder="Optional UPI handle (e.g., temple@upi)"
                  className="temple-input font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Payment Instructions
                </label>
                <input
                  type="text"
                  value={form.payment_instructions || ''}
                  onChange={(e) => setForm({ ...form, payment_instructions: e.target.value })}
                  className="temple-input"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary-gold rounded-xl px-8 py-3.5 text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save & Publish Website Content</span>
            </button>
          </div>
        </form>
      )}

      {subTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={addAnnouncement} className="lg:col-span-5 temple-card rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#2D1B10]">New Announcement</h2>
            <input
              type="text"
              required
              value={newAnn.title}
              onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })}
              placeholder="Announcement heading"
              className="temple-input"
            />
            <select
              value={newAnn.category}
              onChange={(e) =>
                setNewAnn({ ...newAnn, category: e.target.value as Announcement['category'] })
              }
              className="temple-input"
            >
              <option value="General">General</option>
              <option value="Timings">Timings</option>
              <option value="Festival">Festival</option>
              <option value="Darshanam">Darshanam</option>
              <option value="Seva">Seva</option>
              <option value="Urgent">Urgent</option>
            </select>
            <textarea
              rows={3}
              required
              value={newAnn.message}
              onChange={(e) => setNewAnn({ ...newAnn, message: e.target.value })}
              placeholder="Announcement details..."
              className="temple-input"
            />
            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={newAnn.is_pinned}
                onChange={(e) => setNewAnn({ ...newAnn, is_pinned: e.target.checked })}
              />
              <span>Pin to top navigation bar</span>
            </label>
            <button
              type="submit"
              className="btn-primary-gold w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Publish Announcement
            </button>
          </form>

          <div className="lg:col-span-7 temple-card rounded-2xl p-6 space-y-3">
            <h3 className="font-serif text-xl font-bold text-[#2D1B10]">Active Announcements</h3>
            {loadingAux ? (
              <LoadingSpinner />
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#2D1B10]">{a.title}</span>
                      {a.is_pinned && (
                        <span className="rounded-full bg-[#D5A34B]/25 px-2 py-0.5 text-[10px] font-semibold text-[#49301D]">
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#49301D]/80">{a.message}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAnnouncement(a.id)}
                    className="rounded-lg border border-red-200 p-2 text-red-700 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'messages' && (
        <div className="temple-card rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-xl font-bold text-[#2D1B10]">
            Devotee Contact Inquiries ({messages.length})
          </h2>
          {loadingAux ? (
            <LoadingSpinner />
          ) : messages.length === 0 ? (
            <p className="text-sm text-[#49301D]/70">No inquiries submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#FFF9ED] border border-[#D5A34B]/25 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-sm text-[#2D1B10]">{m.subject}</div>
                    <div className="text-xs text-[#B88945]">
                      {m.name} · {m.mobile_number} {m.email ? `· ${m.email}` : ''} ·{' '}
                      {formatDateTime(m.created_at)}
                    </div>
                    <p className="text-xs sm:text-sm text-[#49301D]/85 pt-1">{m.message}</p>
                  </div>
                  <select
                    value={m.status}
                    onChange={(e) =>
                      updateMessageStatus(m.id, e.target.value as ContactMessage['status'])
                    }
                    className="temple-input w-auto text-xs"
                  >
                    <option value="new">New</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
