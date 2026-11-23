# Submarina Trips — Production Platform Documentation

**Submarina Trips** (`https://submarinatrips.com`) is a high-performance, multilingual private driver and excursion booking platform serving Luxor, Egypt. Built with React, Vite, TypeScript, Tailwind CSS, and Supabase, it empowers travelers to reserve private chauffeured transfers and tours with instant cash pricing, while providing the licensed driver (Mostafa) an intuitive dispatch hub and route manager.

---

## 1. System Architecture & Tech Stack

- **Frontend:** React 19, TypeScript 5, Vite 6, Tailwind CSS 4, Lucide Icons, Canvas Confetti.
- **Backend & Database:** Supabase (PostgreSQL 15+, Row Level Security, Auth, Storage, Edge Functions / Deno runtime).
- **Abuse Prevention:** Cloudflare Turnstile (lazy-loaded invisible challenge on booking submissions) + in-database rate limits (10/hr per phone) + client/server honeypot fields.
- **Transactional Email:** Resend API via Supabase Edge Functions (`booking-notify`, `booking-decision-notify`, `booking-cancel-notify`).
- **AI Route Localization:** Google Gemini 2.5 Flash via Edge Function `translate-route` with automatic local dictionary fallback (`autoTranslateRoute`).
- **Internationalization (i18n):** Complete 7-language support (`en`, `ar`, `de`, `es`, `fr`, `it`, `zh`) with dynamic RTL directionality for Arabic.
- **Hosting & CI/CD:** Vercel (production auto-deploy from `master`) + GitHub Actions CI (Typecheck, Lint, Test, Build).

---

## 2. Quick Start & Local Setup

### Prerequisites
- Node.js 20+ (recommended LTS)
- npm 10+
- Git

### Installation
```bash
# 1. Clone the repository
git clone https://github.com/essam778/Mostafa-Driver.git
cd Mostafa-Driver

# 2. Install dependencies
npm ci

# 3. Configure local environment variables
cp .env.example .env
# Edit .env with your Supabase project credentials and Turnstile site key

# 4. Start the local development server
npm run dev
```

The application will be running locally at `http://localhost:5173`.

---

## 3. Available npm Scripts

| Script | Command | Purpose |
|---|---|---|
| `npm run dev` | `vite` | Start local Vite development server with Hot Module Replacement |
| `npm run build` | `tsc -b && vite build` | Typecheck and compile production bundle into `dist/` |
| `npm run preview` | `vite preview` | Locally preview the compiled production build |
| `npm test` | `vitest run` | Run complete unit test suite (108 tests across 11 suites) |
| `npm run test:watch` | `vitest` | Run test suite in interactive watch mode |
| `npm run lint` | `eslint .` | Lint codebase for TypeScript and React syntax/style rules |
| `npx tsc --noEmit` | `tsc --noEmit` | Run pure TypeScript typechecker without emitting artifacts |

---

## 4. Environment Variables & Secret Configuration

### A. Client-Side Variables (`.env` / Vercel Environment Variables)
These variables are prefixed with `VITE_` and are bundled into the browser client:

| Variable Name | Required | Description | Example / Default |
|---|---|---|---|
| `VITE_SUPABASE_URL` | **Yes** | Public Supabase project URL | `https://cfssevntrdspvewbvjfj.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | **Yes** | Public Supabase anonymous client key | `eyJhbGciOi...` |
| `VITE_TURNSTILE_SITE_KEY` | **Yes** | Cloudflare Turnstile public site key | `0x4AAAAAA...` |

> [!CAUTION]
> Never expose service role keys, Resend API keys, or Gemini keys in `.env` or prefix them with `VITE_`. Vite embeds `VITE_` variables directly into public client JavaScript!

### B. Supabase Edge Function Secrets (Configured via CLI or Dashboard)
These secrets are securely stored on Supabase and accessible only within backend Edge Functions:

```bash
# Set production secrets via Supabase CLI:
npx supabase secrets set \
  DRIVER_EMAIL="submarinatrips@gmail.com" \
  RESEND_API_KEY="re_..." \
  RESEND_FROM_EMAIL="Submarina Trips <info@submarinatrips.com>" \
  SITE_ORIGIN="https://submarinatrips.com" \
  SITE_URL="https://submarinatrips.com" \
  TURNSTILE_SECRET_KEY="0x4AAAAAA..." \
  GEMINI_API_KEY="AQ.Ab8..." \
  GEMINI_MODEL="gemini-2.5-flash"
```

| Secret Name | Edge Function Consumer | Purpose |
|---|---|---|
| `DRIVER_EMAIL` | `booking-notify`, `booking-cancel-notify` | Fallback recipient for driver booking notifications |
| `RESEND_API_KEY` | All notification functions | Resend transactional email API authorization |
| `RESEND_FROM_EMAIL` | All notification functions | Sender identity (must match verified Resend domain) |
| `SITE_ORIGIN` | All functions | Exact CORS origin restriction (prevents cross-site abuse) |
| `SITE_URL` | `booking-notify` | Base URL used to build booking tracking links (`/trip/<token>`) |
| `TURNSTILE_SECRET_KEY` | `create-booking-secure` | Cloudflare private secret for verifying Turnstile tokens |
| `GEMINI_API_KEY` | `translate-route` | Google AI Studio API key (`x-goog-api-key`) for route translation |
| `GEMINI_MODEL` | `translate-route` | Target Gemini model (defaults to `gemini-2.5-flash`) |
| `SUPABASE_SERVICE_ROLE_KEY` | `create-booking-secure`, `translate-route` | Auto-injected by Supabase for privileged internal operations |

---

## 5. Supabase Edge Functions Guide

All Edge Functions reside in `supabase/functions/` and are deployed with `--no-verify-jwt` because internal cryptographic/JWT authentication checks are implemented within each handler:

### 1. `create-booking-secure`
- **Path:** `supabase/functions/create-booking-secure/index.ts`
- **Auth:** Public / Anonymous (Turnstile protected).
- **Purpose:** Verifies Cloudflare Turnstile token via Cloudflare `siteverify` API, validates input payloads, resolves optional authenticated user IDs, and executes privileged database procedure `create_booking_secure` via the Supabase Service Role client.
- **Deploy:** `npx supabase functions deploy create-booking-secure --no-verify-jwt`

### 2. `booking-notify`
- **Path:** `supabase/functions/booking-notify/index.ts`
- **Auth:** Token-authenticated (requires valid unguessable `public_token`).
- **Purpose:** Claims notification status (`notified_at`) and sends an instant dispatch notification email to the driver inbox when a tourist creates a booking.
- **Deploy:** `npx supabase functions deploy booking-notify --no-verify-jwt`

### 3. `booking-decision-notify`
- **Path:** `supabase/functions/booking-decision-notify/index.ts`
- **Auth:** Driver JWT (`Authorization: Bearer <driver_token>` verified against `public.driver_admins`).
- **Purpose:** Sends branded customer confirmation or polite decline emails with the driver's note, confirmed cash price, and direct WhatsApp contact link.
- **Deploy:** `npx supabase functions deploy booking-decision-notify --no-verify-jwt`

### 4. `booking-cancel-notify`
- **Path:** `supabase/functions/booking-cancel-notify/index.ts`
- **Auth:** Token-authenticated (requires valid unguessable `public_token`).
- **Purpose:** Claims cancellation notification status (`cancel_notified_at`) and alerts the driver immediately if a customer self-cancels their pending/confirmed trip.
- **Deploy:** `npx supabase functions deploy booking-cancel-notify --no-verify-jwt`

### 5. `translate-route`
- **Path:** `supabase/functions/translate-route/index.ts`
- **Auth:** Driver JWT (`Authorization: Bearer <driver_token>` verified against `public.driver_admins`).
- **Purpose:** Calls Google Gemini 2.5 Flash via `x-goog-api-key` header to translate custom tour route names, descriptions, pickup/dropoff points, and badges into 6 languages (`ar`, `de`, `es`, `fr`, `it`, `zh`).
- **Deploy:** `npx supabase functions deploy translate-route --no-verify-jwt`

---

## 6. Manual Database Migrations Guide

Database migrations are located in `supabase/migrations/` and track the evolution of the schema. 

### Migration Application Order (for new environments)
1. `001_init.sql` — Base tables, initial schema, core RPC functions.
2. `002_user_and_fleet_management.sql` — Fleet vehicle management and driver profiles.
3. `003_storage_reviews_and_features.sql` — Storage buckets, reviews schema, feature toggles.
4. `004_performance_indexes.sql` — Performance indexes for bookings, destinations, and reviews.
5. `005_booking_notifications.sql` — Notification timestamps and delivery tracking.
6. `006_security_hardening.sql` — Initial RLS hardening and driver function security.
7. `007_review_moderation.sql` — Review approval triggers and driver moderation flags.
8. `008_reviews_table_and_rls.sql` — Reviews public select and insert policies.
9. `009_driver_profile_rls.sql` — Driver profile security policies.
10. `010_reviews_rls_patch.sql` — Security patch for review submissions.
11. `011_custom_routes_patch.sql` — Support for custom admin-created routes.
12. `012_pricing_rules_and_indexes.sql` — Multi-vehicle whole USD pricing rules and constraints.
13. `013_pricing_editor_rls.sql` — Pricing updates restricted to driver admins.
14. `014_public_pricing_and_routes.sql` — Public destination views and active route queries.
15. `015_clean_orphaned_policies.sql` — Cleanup of orphaned storage and table policies.
16. `016_harden_reviews_and_bookings.sql` — RLS tightening on reviews and bookings tables.
17. `017_fix_create_booking_search_path.sql` — Function search_path and execution grants.
18. `018_driver_phone_rpc.sql` — Secure RPC to resolve driver contact phone.
19. `019_reviews_autopublish.sql` — Automated spam/profanity detection and auto-publishing trigger.
20. `020_route_catalog_safety.sql` — Deletion guards protecting core static catalog routes.
21. `021_cancel_notify.sql` — Column `bookings.cancel_notified_at` for cancel notifications.
22. `022_database_alignment.sql` — Golden state alignment (drops dead tables `fx_rates`, `gallery_photos`, aligns `luxor-media` storage policies).
23. `023_booking_turnstile.sql` — Creation of `create_booking_secure` RPC for service-role execution and revocation of public execution on `create_booking`.

### Verification via `ops/db-check.sql`
After applying migrations or making schema modifications, run `ops/db-check.sql` in the Supabase SQL Editor. The query executes comprehensive integrity tests and must produce:
```
status            | check_name | message
------------------+------------+--------------------------------------------------------
ALL CHECKS PASSED | SUMMARY    | Database schema matches golden state specification 100%
```

---

## 7. Security Architecture

- **Row Level Security (RLS):** Enabled and enforced on 100% of public database tables (`bookings`, `destinations`, `driver_admins`, `driver_profile`, `reviews`). Tourists have zero direct SELECT, INSERT, UPDATE, or DELETE grants on the `bookings` table.
- **Unguessable Tokens:** Bookings are accessible to guests solely via cryptographically random UUID tokens (`public_token`) mapped to the `/trip/:token` route.
- **Service-Role Isolation:** Public booking creation is routed through `create-booking-secure` which validates Turnstile tokens before invoking the database using the Service Role.
- **Automated Spam & Profanity Filtering:** The database trigger in `019_reviews_autopublish.sql` evaluates URLs, email addresses, phone digits, character repetition, excessive uppercase ratios, and English/Arabic profanity, auto-approving clean reviews while holding suspicious entries for driver moderation.
- **Security Headers:** Enforced via `vercel.json`:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy-Report-Only` (monitoring violations without breaking functionality)

---

## 8. Driver Management & Handover References

- **Driver Portal:** Located at `/admin` (requires Supabase Auth login registered in `public.driver_admins`).
- **Driver Guide (Arabic):** Comprehensive single-page operator manual located at `docs/DRIVER_GUIDE.md`.
- **Owner Security Checklist:** Production go-live steps and credential rotation guide located at `ops/OWNER_CHECKLIST.md`.
- **Manual Acceptance Script:** End-to-end verification script located at `ops/ACCEPTANCE.md`.

---

## 9. Primary Contacts & Business Identity

- **Brand:** Submarina Trips
- **Driver & Operator:** Mostafa
- **Primary WhatsApp / Phone:** `+20 101 084 6281` (`201010846281`)
- **Official Email:** `submarinatrips@gmail.com`
- **Transactional Sender:** `Submarina Trips <info@submarinatrips.com>`
- **Live Website:** `https://submarinatrips.com`
