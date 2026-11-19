# Submarina Trips — Comprehensive Architecture & Codebase Guide
**Official Production Domain:** [submarinatrips.com](https://submarinatrips.com)  
**Version:** 3.0 (Multi-Language, USD Fixed Pricing, Supabase Cloud Backend)  
**Maintained For:** Submarina Trips Owner, Administrators & Engineers  

---

## Table of Contents
1. [Tech Stack Overview](#1-tech-stack-overview)
2. [Folder & File-by-File Directory Map](#2-folder--file-by-file-directory-map)
3. [Architecture & End-to-End Data Flows](#3-architecture--end-to-end-data-flows)
   - [3.1 Reservation & Booking Flow](#31-reservation--booking-flow)
   - [3.2 Authentication & Security Flow](#32-authentication--security-flow)
   - [3.3 Real-Time Admin Dispatch Console Flow](#33-real-time-admin-dispatch-console-flow)
   - [3.4 Internationalization (i18n) & SEO Routing Flow](#34-internationalization-i18n--seo-routing-flow)
4. [Component & Method-by-Method Reference](#4-component--method-by-method-reference)
5. [Database Migrations & Supabase Architecture](#5-database-migrations--supabase-architecture)
6. [Scaling & Maintenance Playbook](#6-scaling--maintenance-playbook)
   - [How to add a new excursion or route](#how-to-add-a-new-excursion-or-route)
   - [How to update vehicle rates and pricing](#how-to-update-vehicle-rates-and-pricing)
   - [How to add a new language translation](#how-to-add-a-new-language-translation)
   - [How to upload new fleet and tourist photos](#how-to-upload-new-fleet-and-tourist-photos)
   - [Scaling Supabase and Vercel under high traffic](#scaling-supabase-and-vercel-under-high-traffic)

---

## 1. Tech Stack Overview

| Category | Technology | Version | Purpose & Rationale |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React** + **TypeScript** | 19.x / TS 5.x | Declarative UI component tree with strict compile-time type safety; zero runtime `any` escapes. |
| **Build & Bundler** | **Vite** | 8.x | Lightning-fast HMR in development, Rollup-based tree-shaking, code-splitting, and CSS chunking for sub-second production loads. |
| **Styling & Design** | **Tailwind CSS** | 4.x | Utility-first CSS engine with custom Egyptian color palette (`nile`, `sand`, `ink`, `gold`, `paper`) and dynamic LTR/RTL support. |
| **Routing** | **React Router DOM** | 7.x | Single Page Application (SPA) routing with URL-first localized route parameters (`/:lang/trips/:slug`, `/:lang/book`). |
| **Backend / BaaS** | **Supabase** (PostgreSQL 15) | v2 Client | Managed Postgres database, Row Level Security (RLS), WebSockets Realtime engine, and Storage CDN. |
| **Edge Compute** | **Deno / Supabase Functions** | ES2022 | Serverless dispatch edge function (`booking-notify`) for atomic Resend email notifications without exposing private API keys. |
| **Storage / CDN** | **Supabase Storage** (`luxor-media`) | - | S3-compatible asset storage bucket for driver fleet and tourist experience photography. |
| **Icons & Media** | **Lucide React** | Latest | Lightweight, SVG-based iconography with tree-shakeable imports. |
| **Testing** | **Vitest** + **Testing Library** | 5.x | High-speed unit and integration testing environment mirroring Vite production build configuration. |
| **Hosting & Edge Routing** | **Vercel** | - | Global Edge CDN hosting with SPA fallback rewrites, immutable asset caching, and enterprise HTTP security headers. |

---

## 2. Folder & File-by-File Directory Map

```
luxor-rides/
├── public/                         # Static public assets served at root
│   ├── images/                     # High-res local hero photography (hero-1.webp to hero-5.jpg)
│   ├── favicon.ico                 # Browser tab favicon
│   ├── link_photo.jpg              # 1200x630 OpenGraph social sharing preview (WhatsApp / Facebook)
│   ├── logo.svg                    # Brand vector logo
│   ├── robots.txt                  # Search engine crawl directives & sitemap location
│   └── sitemap.xml                 # 98-URL bilingual XML sitemap (7 languages x 14 pages)
├── src/
│   ├── components/                 # Reusable UI components & layouts
│   │   ├── BookingForm.tsx         # Multi-step booking engine (Vehicle selection, calculations, contact)
│   │   ├── CountrySelect.tsx       # Country code selector with ISO flags for review submissions
│   │   ├── CurrencySwitcher.tsx    # USD / EUR / GBP / EGP currency conversion selector
│   │   ├── FlagIcon.tsx            # SVG country flag rendering
│   │   ├── FleetAndExperience.tsx  # Dynamic photo gallery of real tourists & modern HiAce fleet
│   │   ├── Footer.tsx              # Public site footer with language links, hotline, and disclaimers
│   │   ├── HeroSection.tsx         # Responsive Hero with local image slideshow & primary CTAs
│   │   ├── ImageUpload.tsx         # Direct-to-Supabase image compressor & uploader (WebP format)
│   │   ├── InstallPwaButton.tsx    # Mobile PWA installation prompt trigger
│   │   ├── LanguageSwitcher.tsx    # Dropdown selector for 7 languages (EN, AR, DE, FR, IT, ES, ZH)
│   │   ├── Navbar.tsx              # Responsive top navigation bar with mobile slide-out drawer
│   │   ├── ReviewsSection.tsx      # Customer reviews carousel & submission modal
│   │   ├── SeoHead.tsx             # Dynamic SEO metadata injector (hreflang, title, OpenGraph tags)
│   │   ├── TripsSection.tsx        # 3-Category Excursions grid (Intercity, Airport, VIP Over-Day)
│   │   └── WhatsAppButton.tsx      # Floating WhatsApp hotline button
│   ├── context/
│   │   ├── CurrencyContext.tsx     # Currency rate state and live conversion hooks
│   │   └── I18nContext.tsx         # 7-Language translation dictionaries and direction (LTR/RTL) provider
│   ├── data/
│   │   ├── tripSeoData.ts          # Comprehensive English SEO keywords & search queries for each route
│   │   ├── tripTranslations.ts    # Full route itineraries & landmark translations across 7 languages
│   │   └── trips.ts                # Static baseline configuration for all 13 official routes
│   ├── lib/
│   │   ├── currency.ts             # Currency conversion formulas and formatting utilities
│   │   ├── email.ts                # Client-to-Edge dispatch notification invoker
│   │   └── supabase.ts             # Supabase client instantiation, models, and type definitions
│   ├── pages/
│   │   ├── auth/
│   │   │   └── TouristAuth.tsx     # Traveler sign-up, sign-in, and passwordless authentication
│   │   ├── driver/
│   │   │   └── Dashboard.tsx       # Real-time Admin Dispatch Hub (Rides, Routes, Photos, Reviews, Settings)
│   │   ├── BookingPage.tsx         # Dedicated multi-step booking landing page
│   │   ├── Home.tsx                # Public homepage orchestrating Hero, Trips, Fleet, and Reviews
│   │   ├── TripDetailPage.tsx      # Dedicated SEO landing page for individual excursions
│   │   ├── TripStatus.tsx          # Real-time traveler booking tracking page via secret token
│   │   └── UserDashboard.tsx       # Personal bookings history portal for registered travelers
│   ├── test/                       # Vitest integration test suite (20 passing automated tests)
│   ├── App.tsx                     # Top-level routing, localized wrappers, and lazy-loading boundaries
│   ├── index.css                   # Tailwind v4 theme definitions and font smoothing
│   └── main.tsx                    # React DOM entry point
├── supabase/
│   ├── functions/
│   │   └── booking-notify/         # Deno Edge Function: Resend email & WhatsApp notifications
│   └── migrations/                 # PostgreSQL schema migrations (001_init to 012_security_cleanup)
├── vercel.json                     # Production edge CDN rewrites, cache rules, and security headers
├── vite.config.ts                  # Vite build optimization and manual vendor chunking
└── package.json                    # Dependencies, scripts, and package metadata
```

---

## 3. Architecture & End-to-End Data Flows

### 3.1 Reservation & Booking Flow
```
[Traveler clicks "Book Now" or selects Trip]
                  │
                  ▼
         [BookingPage.tsx]
   - Step 1: Vehicle (Sedan / Luxury / HiAce), Trip Type (One-Way / Round-Trip)
   - Step 2: Passenger contact details (WhatsApp, Email, Flight notes)
                  │
                  ▼
     [supabase.rpc('create_booking')]
   - Validates pickup time (minimum 3 hours advance notice)
   - Enforces rate limiting per phone number
   - Inserts row into `public.bookings` with generated `public_token`
                  │
                  ├───────────────────────────────────────────┐
                  ▼                                           ▼
       [Return `public_token`]                   [sendDriverBookingEmail()]
                  │                                           │
                  ▼                                           ▼
   [Navigate to /trip/:token]              [supabase.functions.invoke('booking-notify')]
   - Real-time booking status banner                          │
   - Direct WhatsApp chauffeur link                           ▼
   - Cash price breakdown in USD ($)          [Resend Email API / WhatsApp Gateway]
                                              - Alerts driver dispatch mailbox
```

### 3.2 Authentication & Security Flow
- **Anonymous Tourists:** Can book trips, check booking status via cryptographic `public_token` UUIDs, and submit reviews without creating an account.
- **Registered Tourists:** Authenticate via Supabase Auth (`TouristAuth.tsx`). RLS policy `tourist_reads_own_bookings` isolates their personal travel history via `(SELECT auth.uid())`.
- **Driver / Administrators:** Login via `/login` and access `/admin`. Supabase RPC function `is_driver()` verifies membership against `driver_admins`. If unauthorized, access is immediately blocked with HTTP 403.

### 3.3 Real-Time Admin Dispatch Console Flow
- **Supabase Realtime Channel (`admin-dispatch-realtime`):** Subscribed to `INSERT`, `UPDATE`, and `DELETE` events on `bookings`, `destinations`, and `reviews`.
- **Audio Chime & Web Notifications:** Synthesizes a dual-tone audio chime (G5 to E6 via Web Audio API) on incoming bookings and triggers browser notifications and vibration alerts.
- **Action Execution:** Admins approve/decline rides with custom USD quotes, edit routes, upload fleet photography to the `luxor-media` storage bucket, and update dispatch preferences.

### 3.4 Internationalization (i18n) & SEO Routing Flow
- **Language Detection:** Defaults to English or detects user browser language.
- **Localized URL Architecture:** Unique URLs for each language:
  - `/en`, `/de`, `/fr`, `/zh`, `/it`, `/es`, `/ar`
  - Dedicated excursion URLs: `/:lang/trips/:slug` (e.g., `/fr/trips/luxor-aswan`)
- **Bidirectional Alternate Links:** Injected dynamically into `<head>` via `SeoHead.tsx` with `hreflang` tags so Google indexes each locale independently.
- **Direction Switching:** `ar` sets `document.documentElement.dir = 'rtl'`, while all other languages render `ltr`.

---

## 4. Component & Method-by-Method Reference

### `src/components/BookingForm.tsx`
- **`BookingForm({ trip, onClearSelectedTrip })`**: Main reservation workflow component.
- **`calculatedPrice`**: Computes live vehicle rate based on sedan baseline, vehicle multiplier, and round-trip discount.
- **`goNext()`**: Validates Step 1 requirements (pickup location, drop-off, date, vehicle choice) before advancing.
- **`handleSubmit(e)`**: Serializes form state into structured metadata notes (`[Vehicle: ... | Trip: ... | Total: ... | Service: ...]`) and executes `supabase.rpc('create_booking', params)`.

### `src/components/TripsSection.tsx`
- **`TripsSection({ onSelectTrip })`**: Renders excursions grouped into 3 distinct sections.
- **`mergedTrips`**: Merges baseline static trips with dynamic admin overrides from `destinations` in Supabase.
- **`renderCard(trip, isVipOverDay)`**: Renders excursion card with pricing matrix, landmark tags, and localized booking links. Golden glow borders applied to VIP Day Excursions.

### `src/components/FleetAndExperience.tsx`
- **`FleetAndExperience({ phone })`**: Queries active tourist and vehicle photography (`slug LIKE 'tourist-photo-%'`) uploaded by the admin. Falls back gracefully to fleet highlight cards if no custom photos exist.

### `src/components/ImageUpload.tsx`
- **`compressImage(file, maxDimension, quality)`**: Client-side canvas compression converting any JPEG/PNG upload into an optimized WebP blob under 1200px.
- **`handleFileChange(e)`**: Uploads compressed image directly to the Supabase Storage bucket `luxor-media` under `trips/` or `gallery/` and returns the CDN public URL.

### `src/pages/driver/Dashboard.tsx`
- **`playBookingChime()`**: Generates non-blocking audio alerts for new dispatch orders without external audio files.
- **`renderFormattedNotes(rawNotes)`**: Parses structured booking metadata and renders clean visual badges for vehicle type, trip type, total USD, and customer notes.
- **`handleOpenEditStaticTrip(tr)`**: Pre-fills the route editor modal with any static card's defaults so the admin can customize its photo, price, or description.
- **`handleSaveTrip(e)`**: Saves route customizations to `public.destinations`, immediately reflecting on public pages.
- **`handleResetStaticTrip(slug)`**: Removes database override row, reverting card to default static settings.
- **`handleSaveGalleryPhoto(e)`**: Uploads customer and vehicle photos directly to the gallery view.
- **`handleSaveSettings(e)`**: Updates dispatch notification email and chauffeur hotline in `driver_profile`.

---

## 5. Database Migrations & Supabase Architecture

All SQL migrations live in `supabase/migrations/` and can be executed safely in the Supabase SQL Editor:

| Migration File | Description |
| :--- | :--- |
| `001_init.sql` | Base tables (`driver_admins`, `destinations`, `bookings`), RLS policies, and core RPC functions. |
| `002_user_and_fleet_management.sql` | User accounts, registered tourist trip history (`get_my_trips`), and driver profile table. |
| `003_storage_reviews_and_features.sql` | Storage bucket `luxor-media`, customer reviews table, and admin booking deletion. |
| `004_performance_indexes.sql` | Partial indexes on active routes, approved reviews, and phone rate limits. |
| `005_booking_notifications.sql` | `notified_at` column tracking for edge dispatch delivery. |
| `006_security_hardening.sql` | Hardens `create_booking` RPC so `user_id` is always sourced from `auth.uid()`. |
| `007_review_moderation.sql` | Review approval workflow columns (`is_approved`, `is_verified`). |
| `008_submarinatrips_schema.sql` | Submarina Trips rebranding, USD currency columns, and composite indexing. |
| `009_fleet_and_tourist_photos.sql` | Fleet tourist photo gallery schema. |
| `010_query_optimization_indexes.sql` | Composite indexes for high-volume admin dispatch and customer reviews queries. |
| `011_platform_settings_email.sql` | Adds dynamic notification email routing to `driver_profile`. |
| `012_security_and_performance_cleanup.sql` | Drops redundant indexes, consolidates RLS policies, scopes SECURITY DEFINER functions, and eliminates Supabase Advisor warnings. |
| `013_fix_anon_rls_and_is_driver_permissions.sql` | Grants execute on `is_driver()` to anon and creates separate, zero-overhead read policies for public visitors on `destinations` and `reviews` to eliminate 401 Unauthorized errors. |

---

## 6. Scaling & Maintenance Playbook

### How to add a new excursion or route
1. Open the Admin Dashboard at `/admin` and select **Routes & Fleet**.
2. Click **Add Custom Route**.
3. Upload a high-resolution photo, provide default pickup and drop-off locations, cash rate in USD, and a description.
4. Click **Save Route**. The new route is immediately live on the homepage and booking form.

### How to update vehicle rates and pricing
1. Go to `/admin` -> **Routes & Fleet**.
2. Click **Edit Route & Photo** on any route card.
3. Update the **Cash Price (USD $)** field.
4. Click **Save Route**. The new price immediately updates across all 7 languages.

### How to add a new language translation
1. Open `src/context/I18nContext.tsx`.
2. Add the language metadata to `LANGUAGES` (e.g., `{ code: 'ru', label: 'Русский', flag: '🇷🇺' }`).
3. Add a translation dictionary in `DICTIONARIES` matching the `TranslationKeys` interface.
4. Add the route code to `src/data/tripTranslations.ts` for trip-specific landmarks.
5. In `public/sitemap.xml`, add the alternate hreflang entries for the new language.

### How to upload new fleet and tourist photos
1. Open `/admin` -> **Tourists & Cars Photos**.
2. Click **Upload Tourist Photo**.
3. Select a category tag (e.g., *Meet & Greet VIP*), enter a brief caption, and upload a photo from your phone or PC.
4. Click **Publish to Website**. The photo appears immediately in the Fleet section of the homepage.

### Scaling Supabase and Vercel under high traffic
- **Static Assets & HTML:** Automatically cached at edge servers worldwide via Vercel's Edge Network (`Cache-Control: public, max-age=31536000, immutable`).
- **Database Scale:** The database is protected by composite partial indexes (`010_query_optimization_indexes.sql`), connection pooling, and subquery-optimized RLS policies (`012_security_and_performance_cleanup.sql`). It handles 10,000+ monthly reservations on the standard Supabase tier without schema modifications.
- **Edge Function Cold Starts:** `booking-notify` runs in sub-100ms on Deno Edge Compute and handles peak booking bursts asynchronously without blocking traveler confirmation screens.
