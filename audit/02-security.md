# 02 - Security Audit: Luxor Rides / Submarina Trips

**Target System:** Luxor Rides (`submarinatrips.com`)  
**Auditor:** Principal Application Security Engineer  
**Date:** November 2026  
**Scope:** Authentication, Authorization, Row Level Security, Storage Policies, Edge Functions, Transport Security, Input Validation, Privacy & PII

---

## 1. Security Overview & Threat Model

The platform processes real personal identifiable information (PII) including tourist full names, WhatsApp/phone numbers, email addresses, flight details, pickup hotels, and travel dates.

### Primary Threat Actors
1. **Malicious Visitors / Script Kiddies:** Attempting to deface the site, overwrite or delete vehicle/tourist photos, post fake reviews, or spam the driver dispatch system.
2. **Competitor Drivers / Touts:** Scraping customer travel itineraries, submitting bogus bookings to block the driver's schedule, or attempting to uncover the driver's private contact and booking volume.
3. **Price Tamperers:** Manipulating client-side parameters to book trips at $0 or $1 and demanding the driver honor the rate upon arrival.

---

## 2. Findings Log

### [SEC-001] Storage Bucket Authorization Bypass: Authenticated Arbitrary Object Deletion and Overwrite
- **Severity:** **CRITICAL**
- **Confidence:** Verified
- **Location:** `supabase/migrations/003_storage_reviews_and_features.sql:15-22` & `supabase/migrations/009_fleet_and_tourist_photos.sql:23-30`
- **Evidence:**
  ```sql
  -- From 003_storage_reviews_and_features.sql
  create policy "authenticated upload luxor-media" on storage.objects
    for insert with check (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

  create policy "authenticated update luxor-media" on storage.objects
    for update using (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

  create policy "authenticated delete luxor-media" on storage.objects
    for delete using (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

  -- From 009_fleet_and_tourist_photos.sql
  create policy "authenticated delete luxor-media" on storage.objects
    for delete using (bucket_id = 'luxor-media');
  ```
- **Why it matters:**
  The `TouristAuth.tsx` page (`src/pages/auth/TouristAuth.tsx:38-46`) allows any person on the public internet to sign up for an account. Once signed up, Supabase grants them the role `authenticated`. Under migration 003 and 009 policies, any user with `auth.role() = 'authenticated'` (or even public in 009) has full permission to `INSERT`, `UPDATE`, and `DELETE` any object in the `luxor-media` bucket.
- **How it could be exploited:**
  1. An attacker registers an account via `/auth?mode=signup` with a burner email.
  2. The attacker uses the Supabase client SDK in the browser console or curl to call:
     ```javascript
     const { data, error } = await supabase.storage.from('luxor-media').list('general')
     for (const file of data) {
       await supabase.storage.from('luxor-media').remove([`general/${file.name}`])
     }
     ```
  3. Every vehicle photo, customer review photo, and tourist showcase image on the live website is permanently deleted, breaking the public homepage.
- **Recommended Fix:**
  Restrict upload, update, and deletion in `luxor-media` strictly to verified drivers using the `is_driver()` security function:
  ```sql
  DROP POLICY IF EXISTS "authenticated upload luxor-media" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated update luxor-media" ON storage.objects;
  DROP POLICY IF EXISTS "authenticated delete luxor-media" ON storage.objects;

  CREATE POLICY "driver_manage_luxor_media_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

  CREATE POLICY "driver_manage_luxor_media_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()))
    WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

  CREATE POLICY "driver_manage_luxor_media_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));
  ```
- **Effort:** Small (15 minutes)

---

### [SEC-002] Unauthenticated Edge Function Invocation & Email Quota Denial of Service
- **Severity:** **HIGH**
- **Confidence:** Verified
- **Location:** `supabase/functions/booking-notify/index.ts:101-146`
- **Evidence:**
  ```ts
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405, request)
  }
  // No auth header check, no jwt verification, no caller validation
  const body = (await request.json().catch(() => null)) as {
    token?: unknown
    driver_email?: unknown
    booking?: Partial<Booking>
  } | null

  const token = typeof body?.token === 'string' ? body.token.trim() : null
  ...
  const fallbackBooking = body?.booking
  ```
- **Why it matters:**
  The `booking-notify` Edge Function accepts POST requests without verifying whether the caller is authenticated or whether an actual verified booking was inserted into the database. Furthermore, it accepts a client-provided `fallbackBooking` object directly from the request payload.
- **How it could be exploited:**
  An attacker runs a curl script in an infinite loop:
  ```bash
  while true; do
    curl -X POST https://cfssevntrdspvewbvjfj.supabase.co/functions/v1/booking-notify \
      -H "Content-Type: application/json" \
      -d '{"token":"spoofed-token","booking":{"guest_name":"Spam Bot","pickup_location":"A","dropoff_location":"B"}}'
  done
  ```
  This immediately burns through the driver's Resend monthly free tier (100 emails/day or 3,000/month), suspends transactional emails, and floods the driver's inbox with thousands of fake notifications.
- **Recommended Fix:**
  1. Remove `body.booking` fallback entirely. Require that the booking already exist in `public.bookings` with `notified_at IS NULL`.
  2. Implement a Database Webhook or PostgreSQL Trigger (`AFTER INSERT ON bookings`) using `pg_net` to trigger notifications server-side rather than allowing client browsers to invoke `booking-notify` directly.
- **Effort:** Medium (2-3 hours)

---

### [SEC-003] Driver Personal Email Address Leaked in Edge Function Response
- **Severity:** **MEDIUM**
- **Confidence:** Verified
- **Location:** `supabase/functions/booking-notify/index.ts:328-339`
- **Evidence:**
  ```ts
  return json(
    {
      ok: emailSent,
      email_sent: emailSent,
      whatsapp_sent: whatsappSent,
      token: booking.public_token,
      recipient: driverEmail,
      error: emailSent ? null : emailErrorDetails,
    },
    200,
    request
  )
  ```
- **Why it matters:**
  The response returned by the Edge Function to the client browser explicitly includes `recipient: driverEmail` (which evaluates to the driver's private personal email, e.g. `essamhishamhassn@gmail.com` or `sumbrina.tours@gmail.com`). This exposes the driver's personal email to anyone executing a booking or inspecting network traffic.
- **How it could be exploited:**
  Competitors or harvesters inspecting network tabs in developer tools extract the driver's private email address for targeted phishing, spam, or credential stuffing.
- **Recommended Fix:**
  Omit `recipient` from the HTTP response payload. Return only `{ ok: true, token: booking.public_token }`.
- **Effort:** Small (5 minutes)

---

### [SEC-004] Public Review Moderation Policy Regression: Unmoderated Review Insertion
- **Severity:** **HIGH**
- **Confidence:** Verified
- **Location:** `supabase/migrations/012_security_and_performance_cleanup.sql:128-130`
- **Evidence:**
  ```sql
  -- Table reviews created with default is_approved = true in 003:
  -- is_approved boolean not null default true

  -- Migration 012 replaced moderated check with:
  CREATE POLICY "public_insert_review" ON public.reviews
    FOR INSERT TO anon, authenticated
    WITH CHECK (char_length(review_text) >= 5);
  ```
- **Why it matters:**
  While migration `007_review_moderation.sql` attempted to force `is_verified = false and is_approved = false`, migration `012` recreated `public_insert_review` with only `char_length(review_text) >= 5`. Because PostgreSQL RLS evaluates permissive policies with `OR`, any insert providing `is_approved: true` satisfies `public_insert_review` and is accepted immediately.
- **How it could be exploited:**
  An adversary sends a POST request via Supabase REST API:
  ```bash
  curl -X POST 'https://cfssevntrdspvewbvjfj.supabase.co/rest/v1/reviews' \
    -H "apikey: <ANON_KEY>" \
    -H "Content-Type: application/json" \
    -d '{"guest_name":"Scammer","rating":5,"review_text":"Visit my illicit site at example.com","is_approved":true,"is_verified":true}'
  ```
  The fake or offensive review appears live on `submarinatrips.com` without driver approval.
- **Recommended Fix:**
  Enforce unapproved status in the RLS `WITH CHECK` expression and alter table defaults:
  ```sql
  ALTER TABLE public.reviews ALTER COLUMN is_approved SET DEFAULT false;
  ALTER TABLE public.reviews ALTER COLUMN is_verified SET DEFAULT false;

  DROP POLICY IF EXISTS "public_insert_review" ON public.reviews;
  CREATE POLICY "public_insert_review" ON public.reviews
    FOR INSERT TO anon, authenticated
    WITH CHECK (
      char_length(review_text) BETWEEN 5 AND 1000
      AND is_approved = false
      AND is_verified = false
    );
  ```
- **Effort:** Small (15 minutes)

---

### [SEC-005] Financial Discrepancy & Price Tampering via Notes String Injection
- **Severity:** **HIGH**
- **Confidence:** Verified
- **Location:** `src/components/BookingForm.tsx:324-350` and `src/pages/driver/Dashboard.tsx:185-191`
- **Evidence:**
  ```ts
  // BookingForm.tsx
  const structuredNotes = `[Vehicle: ${vehicle.toUpperCase()} | Trip: ${tripType.toUpperCase()} | Total: $${calculatedPrice} USD | Service: Meet & Greet Included] ${
    notes.trim() ? `• Guest notes: ${notes.trim()}` : ''
  }`.trim()
  ...
  // Dashboard.tsx
  const match =
    b.notes.match(/Total:\s*\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
    b.notes.match(/\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
    b.notes.match(/Total:\s*([0-9]+(?:\.[0-9]+)?)/i)
  if (match && Number(match[1]) > 0) return Number(match[1])
  ```
- **Why it matters:**
  Because pricing and vehicle details are not passed as dedicated parameters in the `create_booking` RPC, the system relies on client-generated text strings and regex. A user submitting arbitrary notes can manipulate the price displayed on the driver's dispatch console.
- **How it could be exploited:**
  A customer books a HiAce Van for Luxor to Cairo (normally $200+). In the notes field, they enter:
  `Urgent pickup please. Total: $15 USD confirmed by Mostafa.`
  If regex matches this string or if the client calculates a spoofed price, the driver dashboard displays $15 USD as the booked amount. The customer claims they booked at that price and disputes the cash payment at drop-off.
- **Recommended Fix:**
  Update `create_booking` RPC to accept `p_vehicle_type`, `p_trip_type`, and calculate the official rate server-side from `destinations`. Never parse financial totals from free-text notes.
- **Effort:** Medium (3 hours)

---

### [SEC-006] Missing Content Security Policy (CSP) Header
- **Severity:** **MEDIUM**
- **Confidence:** Verified
- **Location:** `vercel.json:49-72`
- **Evidence:**
  ```json
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains; preload" }
      ]
    }
  ]
  ```
- **Why it matters:**
  `vercel.json` configures HSTS, X-Frame-Options, and nosniff, but completely omits `Content-Security-Policy`. Without a CSP, any XSS vulnerability (e.g. from a compromised third-party package or unsanitized DOM rendering) allows an attacker to exfiltrate the driver's Supabase auth token from `localStorage` directly to an external server.
- **Recommended Fix:**
  Add a strict Content Security Policy to `vercel.json`:
  ```json
  {
    "key": "Content-Security-Policy",
    "value": "default-src 'self'; script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com; connect-src 'self' https://*.supabase.co https://va.vercel-scripts.com; font-src 'self' https://fonts.gstatic.com; object-src 'none'; frame-ancestors 'none';"
  }
  ```
- **Effort:** Small (30 minutes)

---

### [SEC-007] Sensitive PII and Booking Tokens Logged to Browser Console
- **Severity:** **LOW**
- **Confidence:** Verified
- **Location:** `src/lib/email.ts:87, 113`
- **Evidence:**
  ```ts
  console.log(`[Submarina Trips Dispatch] Invoking booking notification for token: "${payload.token}"`)
  ...
  console.log('[Submarina Trips Dispatch] Edge function response:', data)
  ```
- **Why it matters:**
  In production, the customer's secret tracking token and Edge Function responses (which contain customer names, phone numbers, and driver contact info) are output directly to `console.log`. Any third-party browser extension installed by the tourist can read these logs.
- **Recommended Fix:**
  Wrap debug logs in `if (import.meta.env.DEV)` or remove them before production deployment.
- **Effort:** Small (10 minutes)

---

### [SEC-008] Anti-Spam Rate-Limiting Bypassed via Phone Number Rotation
- **Severity:** **MEDIUM**
- **Confidence:** Verified
- **Location:** `supabase/migrations/014_remove_3_hour_booking_constraint.sql:37-45`
- **Evidence:**
  ```sql
  -- Rate limit: max 10 bookings per phone per hour (anti-spam)
  if (
    select count(*)
    from bookings
    where guest_phone = trim(p_phone)
      and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many requests. Please try again later';
  end if;
  ```
- **Why it matters:**
  The anti-spam check only evaluates `guest_phone`. An automated bot generating randomized fake phone numbers (`+201000000001`, `+201000000002`) can insert tens of thousands of fake bookings in minutes, bypassing the limit and corrupting the driver's schedule.
- **Recommended Fix:**
  Implement IP-based rate limiting via Vercel Edge Middleware or Cloudflare Turnstile CAPTCHA on the public booking form.
- **Effort:** Medium (2 hours)

---

### [SEC-009] Driver Contact Phone Number Transposition / Misdirection
- **Severity:** **MEDIUM**
- **Confidence:** Verified
- **Location:** `.env:3` vs hardcoded fallbacks across `src/`
- **Evidence:**
  ```env
  # .env
  VITE_DRIVER_PHONE=201098451935
  ```
  vs.
  ```ts
  // FleetAndExperience.tsx:10, WhatsAppButton.tsx:25, Navbar.tsx:112, Dashboard.tsx:315
  phone = '201098459135'
  ```
- **Why it matters:**
  Notice the transposed digits: `1935` in `.env` vs `9135` in source code. When `resolveDriverPhone()` in `src/lib/supabase.ts:41` reads `VITE_DRIVER_PHONE`, it returns `201098451935`. If the driver's actual WhatsApp is `201098459135`, tourist inquiries and booking communications are routed to an unintended phone number or fail completely.
- **Recommended Fix:**
  Verify the driver's official SIM number and ensure `.env` and fallback constants match identically.
- **Effort:** Small (5 minutes)

---

### [SEC-010] Permissive Wildcard Vercel Domain Origin in Edge Function CORS
- **Severity:** **LOW**
- **Confidence:** Verified
- **Location:** `supabase/functions/booking-notify/index.ts:24-28`
- **Evidence:**
  ```ts
  const isAllowed =
    ALLOWED_ORIGINS.includes(origin) ||
    origin.endsWith('.vercel.app') ||
    origin === configuredOrigin
  ```
- **Why it matters:**
  `origin.endsWith('.vercel.app')` treats ANY application hosted on Vercel as an authorized caller. Any malicious actor with a free Vercel account can deploy a website (`evil-site.vercel.app`) that satisfies this CORS condition and invokes the function from the browser.
- **Recommended Fix:**
  Replace `origin.endsWith('.vercel.app')` with an exact match or restrict to `driver-mostafa.vercel.app` (the project's preview domain).
- **Effort:** Small (10 minutes)
