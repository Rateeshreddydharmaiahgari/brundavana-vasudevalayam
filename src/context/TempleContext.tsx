import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { Announcement, TempleSettings, TempleTiming } from '@/types/database';

interface TempleContextValue {
  settings: TempleSettings | null;
  timings: TempleTiming[];
  announcements: Announcement[];
  loading: boolean;
  refreshTempleData: () => Promise<void>;
}

const DEFAULT_SETTINGS: TempleSettings = {
  id: 1,
  temple_name: 'BRUNDAVANA VASUDEVALAYAM',
  subtitle: 'A Sacred Sanctuary of Devotion, Peace & Tradition',
  hero_heading: 'Experience Divine Peace & Blessings',
  hero_subheading: 'Official Temple Portal — Brundavana Vasudevalayam',
  hero_welcome_message:
    'Welcome to Brundavana Vasudevalayam. Explore daily timings, sacred Sevas, Darshanam slots, festivals, and temple updates.',
  hero_image_url: '/images/hero-temple.jpg',
  about_intro: '[Official Temple Introduction — Editable in Admin Portal]',
  about_history: '[Verified Temple History Pending — Editable in Admin Portal]',
  about_significance: '[Verified Spiritual Significance Pending — Editable in Admin Portal]',
  about_mission: '[Temple Mission Statement — Editable in Admin Portal]',
  about_vision: '[Temple Vision Statement — Editable in Admin Portal]',
  about_facilities: [],
  about_image_url: '/images/about-temple.jpg',
  address: '[Official Temple Address Pending — Update in Admin Portal]',
  city_state: '[City, State — Update in Admin Portal]',
  phone: '[Official Temple Phone Pending — Update in Admin Portal]',
  secondary_phone: '',
  email: '[Official Temple Email Pending — Update in Admin Portal]',
  google_maps_embed_url: '',
  google_maps_link: '',
  social_links: {},
  donation_note:
    'Contributions support temple worship, Annadanam, festivals, and community upkeep under temple administration.',
  tax_exemption_verified: false,
  tax_exemption_notice:
    'Tax exemption (80G) eligibility is subject to official temple trust verification.',
  payment_mobile_number: '8790258615',
  payment_upi_id: '',
  payment_account_name: 'BRUNDAVANA VASUDEVALAYAM',
  payment_instructions:
    'Pay via PhonePe, Google Pay, Paytm, or any UPI app to mobile number 8790258615, then enter your UTR / Transaction Reference ID below for temple verification.',
  updated_by: null,
  updated_at: new Date().toISOString(),
};

const TempleContext = createContext<TempleContextValue | undefined>(undefined);

export function TempleProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<TempleSettings | null>(DEFAULT_SETTINGS);
  const [timings, setTimings] = useState<TempleTiming[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshTempleData = useCallback(async () => {
    try {
      const [settingsRes, timingsRes, annRes] = await Promise.all([
        supabase.from('temple_settings').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('temple_timings')
          .select('*')
          .eq('is_published', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('announcements')
          .select('*')
          .eq('is_published', true)
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);

      if (!settingsRes.error && settingsRes.data) {
        setSettings(settingsRes.data as TempleSettings);
      }
      if (!timingsRes.error && timingsRes.data) {
        setTimings(timingsRes.data as TempleTiming[]);
      }
      if (!annRes.error && annRes.data) {
        setAnnouncements(annRes.data as Announcement[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshTempleData();
  }, [refreshTempleData]);

  return (
    <TempleContext.Provider
      value={{
        settings,
        timings,
        announcements,
        loading,
        refreshTempleData,
      }}
    >
      {children}
    </TempleContext.Provider>
  );
}

export function useTemple() {
  const ctx = useContext(TempleContext);
  if (!ctx) throw new Error('useTemple must be used inside TempleProvider');
  return ctx;
}
