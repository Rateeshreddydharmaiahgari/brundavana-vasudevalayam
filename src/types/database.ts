export type AdminRoleType = 'super_admin' | 'temple_admin' | 'content_manager' | 'booking_manager';

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  gotra: string | null;
  nakshatra: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminRole {
  id: string;
  user_id: string;
  role: AdminRoleType;
  granted_by: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TempleFacility {
  title: string;
  description: string;
}

export interface SocialLinks {
  facebook?: string;
  instagram?: string;
  youtube?: string;
  whatsapp?: string;
}

export interface TempleSettings {
  id: number;
  temple_name: string;
  subtitle: string | null;
  hero_heading: string;
  hero_subheading: string | null;
  hero_welcome_message: string;
  hero_image_url: string | null;
  about_intro: string;
  about_history: string;
  about_significance: string;
  about_mission: string;
  about_vision: string;
  about_facilities: TempleFacility[];
  about_image_url: string | null;
  address: string;
  city_state: string | null;
  phone: string;
  secondary_phone: string | null;
  email: string;
  google_maps_embed_url: string | null;
  google_maps_link: string | null;
  social_links: SocialLinks;
  donation_note: string;
  tax_exemption_verified: boolean;
  tax_exemption_notice: string;
  payment_mobile_number: string;
  payment_upi_id: string | null;
  payment_account_name: string;
  payment_instructions: string;
  updated_by: string | null;
  updated_at: string;
}

export type TimingPeriod = 'morning' | 'afternoon' | 'evening' | 'special' | 'holiday';

export interface TempleTiming {
  id: string;
  title: string;
  period: TimingPeriod;
  start_time: string;
  end_time: string | null;
  days_applicable: string;
  description: string | null;
  is_temporary_override: boolean;
  effective_date: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface DarshanamCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  contribution_amount: number;
  timings: string;
  booking_instructions: string | null;
  daily_limit: number;
  is_vip: boolean;
  is_active: boolean;
  image_url: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SevaService {
  id: string;
  name: string;
  slug: string;
  short_description: string;
  full_description: string;
  contribution_amount: number;
  duration: string | null;
  timings: string | null;
  prasadam_details: string | null;
  image_url: string | null;
  icon_name: string;
  is_featured: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'rejected' | 'cancelled';

export interface SevaBooking {
  id: string;
  booking_reference: string;
  user_id: string | null;
  seva_id: string;
  seva_name_snapshot: string;
  amount_snapshot: number;
  devotee_name: string;
  mobile_number: string;
  preferred_date: string;
  participants: number;
  gotra: string | null;
  nakshatra: string | null;
  additional_info: string | null;
  status: BookingStatus;
  payment_status: 'pending' | 'paid' | 'pay_at_temple' | 'failed' | 'refunded';
  payment_utr: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DarshanamBooking {
  id: string;
  booking_reference: string;
  user_id: string | null;
  darshanam_id: string;
  category_name_snapshot: string;
  amount_snapshot: number;
  devotee_name: string;
  mobile_number: string;
  preferred_date: string;
  preferred_slot: string;
  devotee_count: number;
  additional_info: string | null;
  status: BookingStatus;
  payment_status: 'pending' | 'not_required' | 'paid' | 'pay_at_temple' | 'failed' | 'refunded';
  payment_utr: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Festival {
  id: string;
  title: string;
  slug: string;
  description: string;
  start_date: string;
  end_date: string | null;
  timings: string | null;
  special_pooja_info: string | null;
  participation_info: string | null;
  image_url: string | null;
  status: 'upcoming' | 'ongoing' | 'completed';
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface TempleEvent {
  id: string;
  festival_id: string | null;
  title: string;
  description: string;
  event_date: string;
  event_timings: string | null;
  location: string | null;
  special_pooja_info: string | null;
  registration_required: boolean;
  registration_info: string | null;
  image_url: string | null;
  status: 'upcoming' | 'completed' | 'cancelled';
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type GalleryCategory = 'Temple' | 'Festivals' | 'Pooja' | 'Devotional Events' | 'Videos';

export interface GalleryItem {
  id: string;
  title: string;
  description: string | null;
  category: GalleryCategory;
  media_type: 'image' | 'video';
  media_url: string;
  thumbnail_url: string | null;
  storage_path: string | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export type DonationCategory =
  | 'General Donation'
  | 'Temple Development'
  | 'Annadanam'
  | 'Festival Donations'
  | 'Custom Donation';

export interface Donation {
  id: string;
  receipt_number: string | null;
  transaction_reference: string;
  user_id: string | null;
  devotee_name: string;
  mobile_number: string;
  email: string | null;
  category: DonationCategory;
  amount: number;
  currency: string;
  payment_method: string;
  payment_status: 'created' | 'pending' | 'verified' | 'failed' | 'refunded';
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  payment_utr: string | null;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: 'General' | 'Timings' | 'Festival' | 'Darshanam' | 'Seva' | 'Urgent';
  is_pinned: boolean;
  is_published: boolean;
  starts_at: string | null;
  expires_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_phone: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  mobile_number: string;
  email: string | null;
  subject: string;
  message: string;
  status: 'new' | 'in_review' | 'resolved';
  created_at: string;
  updated_at: string;
}

export interface AdminDashboardStats {
  total_devotees: number;
  total_bookings: number;
  total_seva_bookings: number;
  total_darshanam_bookings: number;
  todays_bookings: number;
  pending_bookings: number;
  total_donations_amount: number;
  verified_donations_count: number;
  upcoming_festivals: number;
  unread_messages: number;
}
