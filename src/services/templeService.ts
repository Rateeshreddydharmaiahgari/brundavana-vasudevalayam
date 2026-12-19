import { supabase } from '@/lib/supabase';
import { sanitizeText } from '@/utils/formatters';
import type {
  DarshanamBooking,
  DarshanamCategory,
  Donation,
  Festival,
  GalleryItem,
  SevaBooking,
  SevaService,
  TempleEvent,
} from '@/types/database';

export async function fetchActiveSevas(): Promise<SevaService[]> {
  const { data, error } = await supabase
    .from('seva_services')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as SevaService[];
}

export async function fetchActiveDarshanam(): Promise<DarshanamCategory[]> {
  const { data, error } = await supabase
    .from('darshanam_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) throw error;
  return (data ?? []) as DarshanamCategory[];
}

export async function checkDarshanamAvailability(
  darshanamId: string,
  dateISO: string,
): Promise<{ available: boolean; remaining: number; daily_limit: number; booked: number }> {
  const { data, error } = await supabase.rpc('get_darshanam_availability', {
    p_darshanam_id: darshanamId,
    p_date: dateISO,
  });
  if (error) throw error;
  return data as { available: boolean; remaining: number; daily_limit: number; booked: number };
}

export async function fetchPublishedFestivals(): Promise<Festival[]> {
  const { data, error } = await supabase
    .from('festivals')
    .select('*')
    .eq('is_published', true)
    .order('start_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Festival[];
}

export async function fetchPublishedEvents(): Promise<TempleEvent[]> {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('is_published', true)
    .order('event_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as TempleEvent[];
}

export async function fetchPublishedGallery(limit?: number): Promise<GalleryItem[]> {
  let query = supabase
    .from('gallery')
    .select('*')
    .eq('is_published', true)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as GalleryItem[];
}

export async function createSevaBooking(input: {
  seva_id: string;
  devotee_name: string;
  mobile_number: string;
  preferred_date: string;
  participants: number;
  gotra?: string;
  nakshatra?: string;
  additional_info?: string;
  user_id?: string | null;
}): Promise<SevaBooking> {
  const payload = {
    seva_id: input.seva_id,
    seva_name_snapshot: 'pending-trigger',
    amount_snapshot: 0,
    booking_reference: 'pending-trigger',
    devotee_name: sanitizeText(input.devotee_name, 120),
    mobile_number: sanitizeText(input.mobile_number, 20),
    preferred_date: input.preferred_date,
    participants: Math.min(Math.max(Number(input.participants) || 1, 1), 50),
    gotra: input.gotra ? sanitizeText(input.gotra, 80) : null,
    nakshatra: input.nakshatra ? sanitizeText(input.nakshatra, 80) : null,
    additional_info: input.additional_info ? sanitizeText(input.additional_info, 500) : null,
    user_id: input.user_id ?? null,
  };

  // Guests cannot SELECT back from seva_bookings due to strict RLS privacy,
  // so we generate a client-known UUID when logged out or select when logged in.
  if (input.user_id) {
    const { data, error } = await supabase
      .from('seva_bookings')
      .insert(payload)
      .select('*')
      .single();
    if (error) throw error;
    return data as SevaBooking;
  }

  const { data, error } = await supabase.rpc('create_guest_seva_booking', {
    p_seva_id: payload.seva_id,
    p_devotee_name: payload.devotee_name,
    p_mobile_number: payload.mobile_number,
    p_preferred_date: payload.preferred_date,
    p_participants: payload.participants,
    p_gotra: payload.gotra,
    p_nakshatra: payload.nakshatra,
    p_additional_info: payload.additional_info,
  });
  if (error) throw error;
  return data as SevaBooking;
}

export async function createDarshanamBooking(input: {
  darshanam_id: string;
  devotee_name: string;
  mobile_number: string;
  preferred_date: string;
  preferred_slot: string;
  devotee_count: number;
  additional_info?: string;
  user_id?: string | null;
}): Promise<DarshanamBooking> {
  const payload = {
    darshanam_id: input.darshanam_id,
    category_name_snapshot: 'pending-trigger',
    amount_snapshot: 0,
    booking_reference: 'pending-trigger',
    devotee_name: sanitizeText(input.devotee_name, 120),
    mobile_number: sanitizeText(input.mobile_number, 20),
    preferred_date: input.preferred_date,
    preferred_slot: sanitizeText(input.preferred_slot, 80),
    devotee_count: Math.min(Math.max(Number(input.devotee_count) || 1, 1), 20),
    additional_info: input.additional_info ? sanitizeText(input.additional_info, 500) : null,
    user_id: input.user_id ?? null,
  };

  if (input.user_id) {
    const { data, error } = await supabase
      .from('darshanam_bookings')
      .insert(payload)
      .select('*')
      .single();
    if (error) throw error;
    return data as DarshanamBooking;
  }

  const { data, error } = await supabase.rpc('create_guest_darshanam_booking', {
    p_darshanam_id: payload.darshanam_id,
    p_devotee_name: payload.devotee_name,
    p_mobile_number: payload.mobile_number,
    p_preferred_date: payload.preferred_date,
    p_preferred_slot: payload.preferred_slot,
    p_devotee_count: payload.devotee_count,
    p_additional_info: payload.additional_info,
  });
  if (error) throw error;
  return data as DarshanamBooking;
}

export async function submitContactMessage(input: {
  name: string;
  mobile_number: string;
  email?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const { error } = await supabase.from('contact_messages').insert({
    name: sanitizeText(input.name, 120),
    mobile_number: sanitizeText(input.mobile_number, 20),
    email: input.email ? sanitizeText(input.email, 160) : null,
    subject: sanitizeText(input.subject, 160),
    message: sanitizeText(input.message, 1500),
    status: 'new',
  });
  if (error) throw error;
}

export async function fetchDevoteeHistory(userId: string): Promise<{
  sevaBookings: SevaBooking[];
  darshanamBookings: DarshanamBooking[];
  donations: Donation[];
}> {
  const [sevaRes, darRes, donRes] = await Promise.all([
    supabase
      .from('seva_bookings')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('darshanam_bookings')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('donations')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  if (sevaRes.error) throw sevaRes.error;
  if (darRes.error) throw darRes.error;
  if (donRes.error) throw donRes.error;

  return {
    sevaBookings: (sevaRes.data ?? []) as SevaBooking[],
    darshanamBookings: (darRes.data ?? []) as DarshanamBooking[],
    donations: (donRes.data ?? []) as Donation[],
  };
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadTempleImage(
  file: File,
  folder: 'gallery' | 'sevas' | 'festivals' | 'events' | 'settings',
): Promise<{ publicUrl: string; storagePath: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, or AVIF images are allowed.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image size must be 5 MB or less.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storagePath = `${folder}/${safeName}`;

  const { error } = await supabase.storage.from('temple-media').upload(storagePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) throw error;

  const { data } = supabase.storage.from('temple-media').getPublicUrl(storagePath);
  return { publicUrl: data.publicUrl, storagePath };
}
