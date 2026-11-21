# 05 - Prioritized Remediation Roadmap: Luxor Rides / Submarina Trips

**Target System:** Luxor Rides (`submarinatrips.com`)  
**Auditor:** Principal Software Architect & Application Security Engineer  
**Date:** November 2026  
**Implementation Strategy:** Security-First, Non-Destructive, Zero-Downtime

---

## Roadmap Overview

Remediation must proceed in strict order: **Lock down critical security and authorization holes first** before refactoring database tables or decomposing components. Applying code cleanups while permissions are broken leaves the system vulnerable during deployment.

```mermaid
flowchart TD
    subgraph Day1["Phase 1: Do Today (Critical Security)"]
        A1["SEC-001: Fix Storage RLS (luxor-media)"] --> A2["SEC-004: Lock Reviews Moderation Policy"]
        A2 --> A3["SEC-002 & SEC-003: Harden booking-notify Edge Function"]
    end

    subgraph Week1["Phase 2: This Week (Data Integrity & Core Fixes)"]
        B1["SEC-005: Update create_booking RPC with Vehicle & Price"] --> B2["BUG-001: Fix TripStatus.tsx USD Price Display"]
        B2 --> B3["SEC-009: Correct Driver Phone in .env"]
        B3 --> B4["SEC-006: Add CSP Header in vercel.json"]
        B4 --> B5["SEC-007: Strip Console.log PII in email.ts"]
    end

    subgraph Month1["Phase 3: This Month (Architecture & Code Quality)"]
        C1["ARC-001: Separate destinations and gallery_photos"] --> C2["DEAD-001: Remove unused packages (motion) & files"]
        C2 --> C3["ARC-002: Decompose Dashboard.tsx into modular tabs"]
        C3 --> C4["LINT-001: Install & Configure ESLint"]
    end

    subgraph Future["Phase 4: Later / Nice-to-Have"]
        D1["FEAT-001: Automated Tourist WhatsApp Notification on Confirmation"]
        D2["FEAT-002: Real-time Driver Availability Calendar"]
        D3["PERF-001: Externalize i18n to CDN JSON Chunks"]
    end

    Day1 --> Week1
    Week1 --> Month1
    Month1 --> Future
```

---

## Phase 1: "Do Today" (Critical Security Hotfixes)

### 1. Fix Storage Bucket RLS Policies (`luxor-media`)
- **Finding ID:** `SEC-001`
- **Action:** Execute SQL script in Supabase SQL Editor to drop permissive upload/delete policies and restrict write operations strictly to drivers (`is_driver()`).
- **Risk / What Could Break:** If `is_driver()` returns false for the admin, image uploads in the Admin Dashboard will fail.
- **Verification & Test Plan:**
  1. Apply SQL script in Supabase SQL Editor.
  2. Log into Admin Dashboard as driver (`/admin`), upload a test car photo. Verify upload succeeds.
  3. Open incognito window, sign up as a regular tourist, run `supabase.storage.from('luxor-media').remove(['...'])` in console. Verify request returns `403 Forbidden` / error.

### 2. Lock Reviews Moderation Policy
- **Finding ID:** `SEC-004`
- **Action:** Update RLS on `public.reviews` so that `public_insert_review` enforces `WITH CHECK (is_approved = false AND is_verified = false)`.
- **Risk / What Could Break:** None. Legitimate visitors submitting reviews will always be set to pending.
- **Verification & Test Plan:**
  1. Submit a review from homepage (`ReviewsSection.tsx`). Verify it is inserted with `is_approved: false`.
  2. Attempt curl insert with `is_approved: true`. Verify insertion is rejected or overridden by database default.

### 3. Harden `booking-notify` Edge Function
- **Finding IDs:** `SEC-002`, `SEC-003`, `SEC-010`
- **Action:**
  1. Disallow `body.booking` fallback without an existing verified booking record in database.
  2. Remove `recipient: driverEmail` from HTTP response payload.
  3. Restrict CORS origins strictly to `https://submarinatrips.com` and `https://driver-mostafa.vercel.app`.
- **Risk / What Could Break:** If client booking creation fails to save to database before invoking `booking-notify`, notifications will not send.
- **Verification & Test Plan:**
  1. Trigger test booking through `/book`. Verify booking appears in DB and driver receives Resend email.
  2. Call Edge Function with curl without a valid token. Verify it returns `400 Bad Request` or `404 Not Found` without sending email.

---

## Phase 2: "This Week" (Data Integrity & Front-Facing Bugs)

### 1. Update `create_booking` RPC to Accept Vehicle & Price Directly
- **Finding ID:** `SEC-005`
- **Action:**
  Update `create_booking` function signature and implementation:
  ```sql
  create or replace function public.create_booking(
    p_destination uuid,
    p_pickup text,
    p_dropoff text,
    p_pickup_at timestamptz,
    p_passengers int,
    p_bags int,
    p_name text,
    p_phone text,
    p_email text,
    p_notes text,
    p_vehicle_type text default 'sedan',
    p_trip_type text default 'one-way',
    p_price_usd numeric(10,2) default null
  ) returns uuid ...
  ```
  Update `BookingForm.tsx:328-352` to pass these parameters directly instead of burying them in the `notes` text.
- **Risk / What Could Break:** Existing frontend code calling old parameter signatures could fail if migration is not backward-compatible (use `DEFAULT NULL` on new arguments).
- **Verification & Test Plan:** Submit a HiAce Van booking. Check `public.bookings` in Supabase table editor to verify `vehicle_type = 'hiace'` and `price_usd` are populated in dedicated columns.

### 2. Fix Price Display & Currency Inconsistency in `TripStatus.tsx`
- **Finding ID:** `BUG-001` (Architectural flaw in `TripStatus.tsx:140, 237`)
- **Action:**
  In `TripStatus.tsx`, resolve price correctly:
  ```ts
  const rawCashPrice = t.price_usd ?? t.final_price_egp ?? t.est_price_egp
  ```
  Ensure legacy records with large EGP figures (e.g. > 500) are converted or clearly labeled, and update the display label so `$3,000 USD` is never rendered for a 3,000 EGP trip.
- **Risk / What Could Break:** Legacy bookings made before November 2026 may display converted rates.
- **Verification & Test Plan:** Open `/trip/<token>` for an active booking. Verify the price displayed exactly matches the rate selected during checkout (e.g. `$53 USD`).

### 3. Correct Driver Phone Transposition in `.env`
- **Finding ID:** `SEC-009`
- **Action:** Update `.env` to set `VITE_DRIVER_PHONE=201098459135` (matching the codebase and driver WhatsApp).
- **Verification & Test Plan:** Click WhatsApp button on mobile viewport. Verify WhatsApp chat opens with `+20 109 845 9135`.

### 4. Configure Content Security Policy (CSP) in `vercel.json`
- **Finding ID:** `SEC-006`
- **Action:** Add CSP header in `vercel.json:50-72`.
- **Risk / What Could Break:** Third-party scripts, fonts, or images may be blocked if domains are omitted from allowlist.
- **Verification & Test Plan:** Deploy to Vercel preview branch. Open browser developer console. Verify zero CSP violation errors.

### 5. Remove PII Console Logs in `src/lib/email.ts`
- **Finding ID:** `SEC-007`
- **Action:** Remove or gate `console.log` statements in `src/lib/email.ts:87, 113`.

---

## Phase 3: "This Month" (Architecture, Refactoring & Code Quality)

### 1. Separate Destinations and Gallery Photos Table
- **Finding ID:** `ARC-001`
- **Action:** Create dedicated `public.gallery_photos` table (`id`, `title`, `tag`, `image_url`, `section` enum `'fleet' | 'tourists'`, `display_order`, `created_at`). Migrate gallery rows from `destinations` to `gallery_photos`.
- **Benefit:** Eliminates polymorphic filtering, simplifies route queries, and improves query performance.

### 2. Decompose `Dashboard.tsx` (3,368 lines) into Focused Subcomponents
- **Finding ID:** `ARC-002`
- **Action:** Split into:
  - `src/pages/driver/components/DispatchQueue.tsx`
  - `src/pages/driver/components/RoutesManager.tsx`
  - `src/pages/driver/components/GalleryManager.tsx`
  - `src/pages/driver/components/ReviewsManager.tsx`
  - `src/pages/driver/components/DriverSettings.tsx`
  - `src/pages/driver/components/AudioChime.ts`

### 3. Remove Dead Code & Dependencies
- **Finding ID:** `DEAD-001`
- **Action:**
  - Delete `src/components/FleetAndExperience.tsx`.
  - Delete `src/components/CurrencySwitcher.tsx` (and remove import in `TripStatus.tsx`).
  - Delete `supabase/functions/rates/`.
  - Run `npm uninstall motion`.

### 4. Install & Configure ESLint
- **Finding ID:** `LINT-001`
- **Action:** Add `eslint.config.js` with TypeScript and React Hooks plugin. Add `npm run lint` script to CI/CD pipeline.

---

## Phase 4: "Later / Nice-to-Have" (Product & Business Enhancements)

1. **Automated WhatsApp Notification to Customer on Decision (`FEAT-001`):**
   - When driver clicks "Confirm Ride" in `Dashboard.tsx`, dispatch an automated WhatsApp template or email to the tourist confirming their pickup time and driver details.
2. **Dynamic Driver Availability Calendar (`FEAT-002`):**
   - Prevent overlapping bookings when the driver is already committed to a full-day excursion (e.g. Luxor to Hurghada).
3. **Externalize Static Translations (`PERF-001`):**
   - Move `tripTranslations.ts` into static JSON files served via CDN or loaded dynamically per language.
