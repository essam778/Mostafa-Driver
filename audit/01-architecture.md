# 01 - Architectural Review: Luxor Rides / Submarina Trips

**Project:** Luxor Rides (`submarinatrips.com`)  
**Auditor:** Principal Software Architect & Application Security Engineer  
**Date:** November 2026  
**Scope:** Frontend Architecture, Backend Design, Data Flow, State Management, Scalability, Resilience

---

## 1. Overall System Architecture & Structure

The application is architected as a Client-Side Single Page Application (SPA) built with React 19, Vite 8, TypeScript 5.8, Tailwind CSS, and Framer Motion, deployed on Vercel Edge/Serverless infrastructure. Supabase provides PostgreSQL, Authentication (GoTrue), Row Level Security (RLS), Storage, and Deno Edge Functions.

### Structural Strengths
- **Modular Directory Organization:** Source code is partitioned into `src/components`, `src/pages`, `src/context`, `src/lib`, `src/data`, and `src/test`.
- **Code-Splitting via `React.lazy`:** Heavy route components (`Home`, `TripDetailPage`, `BookingPage`, `Dashboard`, `UserDashboard`, `TouristAuth`, `TripStatus`) are dynamically loaded, preventing large initial bundle penalties.
- **Single-Page Application Routing:** Multi-lingual routing (`/:lang/...`) cleanly managed with a unified `LanguageRouteWrapper` and `RootRedirect` fallback.

### Architectural Anti-Patterns & Critical Design Flaws

#### A. God-Components & Monolithic Files
Several core components violate Single Responsibility:
1. `src/pages/driver/Dashboard.tsx` (**3,368 lines**):
   - Combines dispatch queue management, live Web Audio chime generation, browser push notifications, destination/route CRUD modal management, tourist gallery uploader, fleet car photo uploader, customer review approval/editing, platform settings, price parsing, and dynamic statistics calculation in a single massive file.
2. `src/components/BookingForm.tsx` (**1,086 lines**):
   - Contains multi-step booking logic, vehicle selector, date/time picker, route autocompletion, phone validation, price calculation, honeypot spam protection, RPC dispatch, and email notification triggering.
3. `src/context/I18nContext.tsx` (**1,515 lines**) & `src/data/tripTranslations.ts` (**1,583 lines**):
   - Massive in-memory dictionary objects hardcoding 7 languages into JavaScript memory, increasing bundle size and garbage collection pressure.

#### B. Data Contract Breakage & String Overloading
The communication contract between frontend and database for bookings is broken:
- `BookingForm.tsx:324-350` packs structured booking information (vehicle class, trip type, price) into a free-form text string:
  ```ts
  const structuredNotes = `[Vehicle: ${vehicle.toUpperCase()} | Trip: ${tripType.toUpperCase()} | Total: $${calculatedPrice} USD | Service: Meet & Greet Included] ${
    notes.trim() ? `• Guest notes: ${notes.trim()}` : ''
  }`.trim()
  ```
- `Dashboard.tsx:185-191` attempts to recover this financial data using fragile regular expressions against `b.notes`:
  ```ts
  const match =
    b.notes.match(/Total:\s*\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
    b.notes.match(/\$([0-9]+(?:\.[0-9]+)?)\s*USD/i) ||
    b.notes.match(/Total:\s*([0-9]+(?:\.[0-9]+)?)/i)
  if (match && Number(match[1]) > 0) return Number(match[1])
  ```
- This occurs because the database RPC `create_booking` (`014_remove_3_hour_booking_constraint.sql:8-20`) was never updated to accept `vehicle_type`, `trip_type`, and `price_usd`, even though those columns were created in migration `008_submarinatrips_schema.sql`.

#### C. Polymorphic Anti-Pattern in `destinations` Table
The `destinations` table is used concurrently for two completely different entities:
1. Real transport routes (e.g. `luxor-aswan`, `luxor-hurghada`) with pricing, pickup, dropoff, duration, and distance.
2. Image gallery records (photos of cars and tourists).
- In `Dashboard.tsx:364-365`, photos are differentiated only by slug prefix:
  ```ts
  const gallery = dData.filter((d) => d.slug?.startsWith('tourist-photo-') || d.slug?.startsWith('fleet-photo-'))
  const routes = dData.filter((d) => !d.slug?.startsWith('tourist-photo-') && !d.slug?.startsWith('fleet-photo-'))
  ```
- Consequently, queries loading routes across `TripsSection.tsx:26-27` must append `.not('slug', 'ilike', 'tourist-photo-%').not('slug', 'ilike', 'fleet-photo-%')`.

---

## 2. End-to-End Data Flow & Trust Boundaries

The diagram below traces the lifecycle of a booking from client entry to driver confirmation and customer tracking.

```mermaid
sequenceDiagram
    autonumber
    actor Tourist as Tourist Browser (Untrusted)
    participant Client as BookingForm.tsx
    participant SupabaseDB as Supabase Postgres (RPC)
    participant EdgeFunc as Edge Function (booking-notify)
    participant Resend as Resend Email API
    actor Driver as Driver Admin (Dashboard.tsx)
    participant TripPage as TripStatus.tsx

    Note over Tourist,Client: 1. Booking Creation Phase
    Tourist->>Client: Enters Name, WhatsApp, Date, Selects Vehicle
    Note over Client: Calculates Price on Client (Untrusted)
    Client->>Client: Formats notes: "[Vehicle: SEDAN | Total: $53 USD]"
    Client->>SupabaseDB: rpc('create_booking', params)
    Note over SupabaseDB: Validates pickup_at not past<br/>Limits 10 bookings/phone/hr<br/>Inserts into public.bookings<br/>Returns public_token (UUID)
    SupabaseDB-->>Client: Returns token (UUID)

    Note over Client,EdgeFunc: 2. Dispatch Notification Phase
    Client->>EdgeFunc: invoke('booking-notify', { token, booking, driver_email })
    Note over EdgeFunc: Unauthenticated invocation<br/>Reads bookings table or body.booking
    EdgeFunc->>Resend: POST /emails (to driver)
    Resend-->>EdgeFunc: 200 OK
    EdgeFunc-->>Client: Returns { ok: true, recipient: driverEmail }

    Note over Driver,SupabaseDB: 3. Driver Processing Phase
    Driver->>SupabaseDB: auth.signInWithPassword()
    Driver->>SupabaseDB: rpc('is_driver') -> true
    Driver->>SupabaseDB: SELECT * FROM bookings ORDER BY created_at DESC
    SupabaseDB-->>Driver: Returns booking rows
    Note over Driver: Regex parses notes string to determine price
    Driver->>SupabaseDB: rpc('decide_booking', { p_booking, p_status, p_final_price_egp, p_driver_note })
    Note over SupabaseDB: Updates bookings.status & final_price_egp
    SupabaseDB-->>Driver: Success

    Note over Tourist,TripPage: 4. Tracking Phase
    Tourist->>TripPage: Opens /trip/:token
    TripPage->>SupabaseDB: rpc('get_booking_by_token', { p_token })
    SupabaseDB-->>TripPage: Returns booking details
    Note over TripPage: Reads rawCashPrice = final_price_egp ?? est_price_egp<br/>Renders ${format(rawCashPrice)} USD
```

### Trust Boundary Analysis & Tamper Points
1. **Tamper Point 1: Client Price Calculation (`BookingForm.tsx:191-230`)**
   - The price is computed purely in React state based on `STATIC_TRIPS` or client-fetched `destinations`. The `create_booking` RPC does not compute or record the vehicle-specific USD price.
2. **Tamper Point 2: User Notes Injection (`BookingForm.tsx:324-350`)**
   - Because the driver dashboard reads prices by regex on `notes`, an attacker crafting an automated booking request can inject `notes: "[Vehicle: SEDAN | Total: $1 USD]"` to trick the driver into confirming an incorrect rate.
3. **Tamper Point 3: Direct Edge Function Invocation (`supabase/functions/booking-notify/index.ts:113-146`)**
   - The edge function does not authenticate the caller. Anyone on the internet can call it directly with arbitrary guest details and trigger email dispatch to the driver.
4. **Tamper Point 4: Currency Semantics Flaw (`TripStatus.tsx:140` & `014_remove_3_hour_booking_constraint.sql:47-50`)**
   - The database column `est_price_egp` stores values in Egyptian Pounds (from seed data e.g. 1200 or 3000). The frontend treats this value directly as US Dollars (`format(rawCashPrice)} USD`), turning a 3,000 EGP trip into a displayed **$3,000 USD** charge.

---

## 3. State Management & Browser Storage Inventory

### State Architecture
- **Server State:** Supabase PostgreSQL serves as the primary system of record.
- **Client Cache:** React component local state (`useState`, `useCallback`) manages UI interactions.
- **Global Contexts:**
  - `I18nContext`: Manages active language (`en`, `ar`, `de`, `fr`, `it`, `es`, `zh`), RTL layout flag, and translations.
  - `CurrencyContext`: Manages display currency formatting (currently fixed to `USD`).

### Browser Storage Inventory Table

| Storage Mechanism | Key / Identifier | File & Line | Content Stored | Sensitive? | Should Move to DB? | Failure / Stale Mode Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `localStorage` | `submarina_lang` | `src/App.tsx:40`<br/>`src/context/I18nContext.tsx:1449` | 2-letter language code string (`'en'`, `'ar'`, etc.) | **No** | No (appropriate for client UX preference) | If corrupted or cleared, falls back to Geo-IP detection or browser language safely. |
| `localStorage` | `sb-<project-ref>-auth-token` | `@supabase/supabase-js` internal | JWT Access Token, Refresh Token, User Metadata | **Yes** (Auth credentials) | No (Standard Supabase Auth behavior) | If cleared, session expires and user redirects to login. Vulnerable to token theft if XSS exists. |
| `CacheStorage` | `ride-luxor-v1` | `public/sw.js:1, 5` | Cached shell assets (`/`, `/logo.webp`, `/favicon.ico`, `/manifest.json`, `/assets/*`) | **No** | No | **High Risk:** Cache name is static (`ride-luxor-v1`). Does not invalidate on deployment, serving stale assets indefinitely. |

---

## 4. Scalability Assessment (10x, 100x, 1000x Traffic & Data)

Current baseline: ~5-20 bookings/day, single driver, <1,000 monthly visits.

### Scalability Failure Matrix

| Traffic / Data Tier | Failure Points & Bottlenecks | Impact | Remediation Required |
| :--- | :--- | :--- | :--- |
| **10x Current** (~200 bookings/mo, 10k visits/mo) | 1. `Dashboard.tsx:340` loads all bookings via `select('*')` without pagination.<br/>2. Real-time websocket subscriptions on `reviews` (`ReviewsSection.tsx:53-60`) open concurrent channels.<br/>3. Supabase Free Tier email limit (3 emails/hr for built-in auth, 100/day on Resend free tier). | Admin dashboard slows down slightly; email delivery limits hit during peak tourist seasons. | Add `.limit(50)` with pagination to `Dashboard.tsx`; configure custom Resend domain tier. |
| **100x Current** (~2,000 bookings/mo, 100k visits/mo) | 1. Memory exhaustion in client browser from rendering hundreds of unpaginated cards in `Dashboard.tsx`.<br/>2. `destinations` query overhead caused by mixing gallery images with route records.<br/>3. Edge function cold starts and connection pool exhaustion on Supabase direct Postgres connections. | Admin dashboard hangs or crashes browser tabs; database connection starvation. | Split `destinations` and `gallery_photos` into distinct tables; migrate Edge Function to use Supabase connection pooler (`supavisor`). |
| **1000x Current** (~20,000 bookings/mo, 1M visits/mo) | 1. Full table scan on `bookings` during status queries if composite index is degraded.<br/>2. Single-driver dispatch model collapses (requires multi-driver dispatch, driver assignment, automated conflict detection).<br/>3. Static in-memory translations (`tripTranslations.ts`: 1.5k lines) bloat initial JS parsing on mobile devices. | Critical latency spikes (>3s); unable to dispatch rides; mobile battery drain and jank on 3G Egyptian networks. | Transition to backend dispatch engine; move translations to CDN-hosted JSON chunks loaded on demand. |

---

## 5. Resilience & Error Handling

1. **Network Drops & Supabase Downtime:**
   - In `BookingForm.tsx:352`, if Supabase is unreachable, an inline error is displayed (`setErr(error.message)`). However, no local draft recovery exists. If a tourist refreshes the page mid-booking, all form inputs are lost.
2. **Double Submissions:**
   - Mitigated by `setBusy(true)` disabling the submit button (`BookingForm.tsx:321`). However, if the network hangs before the promise settles, impatient users refreshing may submit duplicate entries.
3. **Timezone Inconsistencies:**
   - Bookings are converted to UTC via `new Date(when).toISOString()` (`BookingForm.tsx:343`).
   - Formatters in `email.ts:47` and `booking-notify/index.ts:80` explicitly pin `timeZone: 'Africa/Cairo'`. This is a strong, verified design practice preventing tourist/driver timezone mix-ups.
4. **Offline PWA Stale Cache Risk:**
   - In `public/sw.js:35-43`, assets are fetched Cache-First (`cached || fetch(...)`). If a new version is deployed to Vercel, client browsers with the service worker installed will continue loading cached JS chunks, causing runtime errors if chunk hashes mismatch.
