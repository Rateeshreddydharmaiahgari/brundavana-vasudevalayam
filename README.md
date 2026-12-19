# BRUNDAVANA VASUDEVALAYAM — Official Temple Website & Admin Management System

A full-stack, production-grade temple web portal and administration system built with **React**, **Vite**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, and **Supabase** (PostgreSQL, Auth, Storage, Row Level Security, and Edge Functions).

---

## Architecture Overview

- **Public Website (`/`, `/about`, `/seva`, `/darshanam`, `/festivals`, `/gallery`, `/donate`, `/contact`)**:
  - Dynamically powered by Supabase PostgreSQL (`temple_settings`, `temple_timings`, `seva_services`, `darshanam_categories`, `festivals`, `events`, `gallery`, `announcements`).
  - Seva & Darshanam bookings enforce server-side price snapshotting, daily quota limits, and unique booking references via Postgres triggers.
  - VIP Darshanam is **disabled by default** and hidden via Row Level Security until explicitly activated by temple administration.
- **Devotee Authentication & Dashboard (`/login`, `/dashboard`)**:
  - Uses **Supabase Phone Authentication** (`+91` Indian mobile SMS OTP) with 60-second resend cooldown and persistent sessions.
  - Protected by strict RLS: devotees can only read/update their own profile and view their own bookings & donations.
- **Separate Admin Portal (`/admin/login`, `/admin/dashboard`)**:
  - Completely separate executive layout protected by server-verified `public.admin_roles` + `public.is_admin()` RLS checks.
  - Public administrator registration is permanently disabled.
  - Modules: Overview (live DB metrics), Temple Timings, Darshanam, Seva & Pooja, Festivals & Events, Booking Management (with CSV export), Devotees, Donations (with CSV export & printable verified receipts), Gallery Manager (Supabase Storage `temple-media`), Website Content & Announcements + Contact Inquiries.
  - Immutable `audit_logs` record administrative actions.

---

## Configuration & Deployment Checklist

### 1. Environment Variables (Frontend)
Copy `.env.example` to `.env` (already configured for Supabase project `rhmkpdjtpbfdbxxxlxmh`):
```env
VITE_SUPABASE_URL=https://rhmkpdjtpbfdbxxxlxmh.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
VITE_RAZORPAY_KEY_ID=rzp_test_...
```
> **Security Rule:** Never put `RAZORPAY_KEY_SECRET` or `SUPABASE_SERVICE_ROLE_KEY` in frontend `.env` files.

### 2. Enable Indian Mobile SMS OTP (`+91`)
1. Open **Supabase Dashboard → Authentication → Providers → Phone**.
2. Enable **Phone** sign-in and configure your chosen SMS provider (e.g., **Twilio**, **MSG91**, or **Vonage**).
3. Test OTP sign-in at `/login`.

### 3. Grant the First Temple Super Administrator (Trusted Process Only)
1. Have the administrator sign in once via `/login` (OTP) or create their user in **Supabase Dashboard → Authentication → Users**.
2. Copy their User UUID (`id`) and run this SQL in **Supabase SQL Editor**:
```sql
INSERT INTO public.admin_roles (user_id, role, is_active, notes)
VALUES ('<ADMIN-USER-UUID>', 'super_admin', true, 'Initial Temple Super Administrator')
ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', is_active = true;
```
3. Sign in at `/admin/login` to access `/admin/dashboard`.

### 4. Deploy Razorpay Edge Functions & Set Secrets (Test Mode First)
Using the Supabase CLI:
```bash
npx supabase login
npx supabase link --project-ref rhmkpdjtpbfdbxxxlxmh
npx supabase secrets set RAZORPAY_KEY_ID=rzp_test_YOUR_KEY_ID RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_TEST_SECRET
npx supabase functions deploy create-razorpay-order --no-verify-jwt
npx supabase functions deploy verify-razorpay-payment --no-verify-jwt
```
Once configured, `/donate` creates server-side Razorpay orders, verifies HMAC-SHA256 payment signatures on the backend, persists verified transactions, and issues official receipts.

### 5. Local Development & Production Build
```bash
npm install
npm run dev      # Local dev server at http://localhost:5173
npm run build    # TypeScript check + production build in dist/
```
