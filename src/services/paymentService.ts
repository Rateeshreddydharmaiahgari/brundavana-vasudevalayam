import { supabase } from '@/lib/supabase';
import type { Donation, DonationCategory } from '@/types/database';
import { sanitizeText } from '@/utils/formatters';

export async function submitMobileUpiDonation(payload: {
  devotee_name: string;
  mobile_number: string;
  email?: string;
  category: DonationCategory;
  amount: number;
  payment_utr: string;
  notes?: string;
}): Promise<Donation> {
  const { data, error } = await supabase.rpc('submit_mobile_upi_donation', {
    p_devotee_name: sanitizeText(payload.devotee_name, 120),
    p_mobile_number: sanitizeText(payload.mobile_number, 20),
    p_email: payload.email ? sanitizeText(payload.email, 160) : null,
    p_category: payload.category,
    p_amount: payload.amount,
    p_payment_utr: sanitizeText(payload.payment_utr, 60),
    p_notes: payload.notes ? sanitizeText(payload.notes, 500) : null,
  });

  if (error) throw new Error(error.message || 'Unable to submit donation.');
  return data as Donation;
}

export async function submitBookingUpiUtr(payload: {
  booking_type: 'seva' | 'darshanam';
  booking_id: string;
  booking_reference: string;
  payment_utr: string;
}): Promise<void> {
  const { error } = await supabase.rpc('submit_booking_upi_utr', {
    p_booking_type: payload.booking_type,
    p_booking_id: payload.booking_id,
    p_booking_reference: payload.booking_reference,
    p_payment_utr: sanitizeText(payload.payment_utr, 60),
  });

  if (error) throw new Error(error.message || 'Unable to save UPI transaction reference.');
}

export async function adminVerifyDonation(donationId: string): Promise<Donation> {
  const { data, error } = await supabase.rpc('admin_verify_donation', {
    p_donation_id: donationId,
  });
  if (error) throw new Error(error.message || 'Unable to verify donation.');
  return data as Donation;
}
