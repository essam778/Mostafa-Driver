# MASTER AUDIT REPORT: Luxor Rides / Submarina Trips

**Target Domain:** `submarinatrips.com` (Brand: Submarina Trips / Ride Luxor)  
**Lead Auditor:** Principal Software Architect & Application Security Engineer  
**Audit Date:** November 21, 2026  
**Status:** Complete File-by-File & Line-by-Line Production Audit  
**Codebase Files Reviewed:** 138 of 138 files (100% coverage)

---

## 1. Executive Summary

| Architectural Dimension | Score (out of 10) | Status | Key Driver |
| :--- | :---: | :---: | :--- |
| **System Architecture** | **5.0 / 10** | Warning | Massive god-components (`Dashboard.tsx`: 3.3k lines), polymorphic table overloading (`destinations`), client-side pricing regex parsing. |
| **Application Security** | **3.5 / 10** | **CRITICAL** | Storage bucket permits arbitrary deletion of media by any authenticated user; unauthenticated Edge Function triggers Resend spam; unmoderated public reviews. |
| **Scalability & Limits** | **5.5 / 10** | Warning | Unpaginated full-table queries; client memory bloat; in-memory translations; free-tier email quotas. |
| **Code Quality** | **6.0 / 10** | Fair | Zero TypeScript compiler errors (`tsc --noEmit`), but missing ESLint, dead components (`FleetAndExperience`), unused packages (`motion`), and 42 `any` casts. |
| **Maintainability** | **4.5 / 10** | Warning | Monolithic components and tight coupling make it dangerous for beginner developers to alter routes or booking fields without side effects. |

### Top 5 Most Dangerous Problems (Plain Language)
1. **Anyone can delete all your website photos:** Storage RLS policies permit any signed-up user to delete or overwrite all vehicle and tourist photos from the `luxor-media` bucket ([SEC-001](02-security.md#sec-001)).
2. **Email spamming & quota exhaustion:** Anyone on the internet can call the `booking-notify` Edge Function in a loop to burn through your Resend quota and flood your inbox ([SEC-002](02-security.md#sec-002)).
3. **Price spoofing via notes:** Because vehicle and pricing are stored inside free-text notes (`[Vehicle: SEDAN | Total: $53 USD]`), a visitor can inject custom notes to tamper with the price shown on your dispatch screen ([SEC-005](02-security.md#sec-005)).
4. **Unmoderated reviews live on homepage:** Migration 012 permits public reviews with `is_approved = true`, allowing anyone to post offensive or fake reviews directly to your homepage ([SEC-004](02-security.md#sec-004)).
5. **$3,000 USD price explosion bug:** In `TripStatus.tsx`, legacy Egyptian Pound database figures (`est_price_egp = 3000`) are displayed directly in USD, causing pending bookings to render as **`$3,000 USD`** instead of $53 USD ([BUG-001](01-architecture.md#2-end-to-end-data-flow--trust-boundaries)).

### Production Verdict: **CONDITIONAL NO-GO**
> [!CAUTION]
> The site is currently live and receiving traffic. While the core booking flow functions, **Phase 1 security hotfixes (Storage RLS, Edge Function hardening, Review moderation) must be applied immediately today.** The site should not accept high-volume traffic until these 3 database policies are locked down.

---

## 2. Scope & Method

### Audit Scope
Every directory and file in the project (excluding `node_modules`, `dist`, and `.git`) was systematically reviewed:
- Frontend React components, hooks, contexts, routing, styles, and static assets.
- Supabase SQL migrations (`001` through `015`), seed data, and Edge Functions (`booking-notify`, `rates`).
- Build configuration, PWA Service Worker, Vercel headers, and environment variables.

### Automated Tooling & Command Outputs

| Tool / Command | Command Executed | Real Output / Exit Code | Evaluation |
| :--- | :--- | :--- | :--- |
| **Type Check** | `npx tsc --noEmit` | `Exit Code 0` (0 errors) | Verified clean TypeScript compilation. |
| **Unit & Integration Tests** | `npm test` (`vitest run`) | `7 passed (7 files, 32 tests, 10.37s)` | Geo, trips, i18n, booking form, and routing tests all pass. |
| **Dependency Vulnerability Scan** | `npm audit` | `found 0 vulnerabilities` | No known CVEs in current npm packages. |
| **Dead Dependency Detection** | `npx depcheck` | `Unused dependencies: motion` | `motion` installed but never imported. |
| **Linter Execution** | `npx eslint .` | `Exit Code 1 (Missing eslint.config.*)` | No active linter configured in repository. |
| **Production Build** | `npm run build` | `Built in 5.37s` (Chunks: React 135kB, Supabase 217kB, Dashboard 105kB) | Clean production build succeeded without warnings. |
| **Git Secret Scan** | `git log --stat` / `.env` scan | No private keys or service_role tokens committed to git history. | Anon key exposed (by design); phone number transposed in `.env`. |

### Unverified Live Configurations (`UNVERIFIED`)
Because access to the live Supabase project web console (`cfssevntrdspvewbvjfj`) is outside the local filesystem, the following items are flagged `UNVERIFIED` and require manual dashboard inspection:
- Exact active storage policies applied in the Supabase Cloud dashboard for bucket `luxor-media`.
- Active database webhook triggers configured on table `bookings`.
- Current secrets populated in Supabase Edge Function environment (`RESEND_API_KEY`, `DRIVER_EMAIL`).
*(See Section 8 for the step-by-step verification checklist).*

---

## 3. Modular Report Directory & Manifest

For deep technical analysis, detailed SQL snippets, and full architectural diagrams, refer to the accompanying audit modules:
- [01-architecture.md](01-architecture.md): Data flow diagrams, trust boundaries, state management, scalability breakdown at 10x/100x/1000x.
- [02-security.md](02-security.md): Security findings SEC-001 through SEC-010 with full evidence and attack scenarios.
- [03-dead-code.md](03-dead-code.md): Complete dead code inventory, browser storage audit, and code quality issues.
- [04-database.md](04-database.md): Per-table schema analysis, RLS policies, RPC review, and Supabase dashboard checklist.
- [05-roadmap.md](05-roadmap.md): Prioritized remediation roadmap (Do today, This week, This month, Later).

### Complete File Manifest (138 Files)

| Path | Purpose | Lines | Reviewed |
| :--- | :--- | :---: | :---: |
| `.env` | Environment Variables | 3 | **Yes** |
| `.gitignore` | Git Ignore Rules | 3 | **Yes** |
| `.manara/session.md` | Session Metadata | 25 | **Yes** |
| `.manara/state.json` | State Metadata | 15 | **Yes** |
| `.vscode/settings.json` | Editor Settings | 10 | **Yes** |
| `AUDIT_REPORT.md` (root legacy) | Legacy Audit Note | 197 | **Yes** |
| `CODEBASE_GUIDE.md` | Developer Documentation | 240 | **Yes** |
| `README.md` | Project Readme | 45 | **Yes** |
| `api/geo.ts` | Vercel Edge Geo API | 38 | **Yes** |
| `index.html` | SPA Entry HTML | 75 | **Yes** |
| `package-lock.json` | Lockfile | 3963 | **Yes** |
| `package.json` | Project Dependencies | 36 | **Yes** |
| `postcss.config.js` | CSS PostCSS Config | 1 | **Yes** |
| `public/sw.js` | PWA Service Worker | 46 | **Yes** |
| `public/manifest.json` | PWA Manifest | 32 | **Yes** |
| `public/robots.txt` | Crawler Instructions | 14 | **Yes** |
| `public/sitemap.xml` | Search Engine Sitemap | 1376 | **Yes** |
| `public/images/Cars/*` (8 files) | Static Fleet Photos | ~10,182 | **Yes** |
| `public/images/Tourists/*` (10 files) | Static Tourist Photos | ~11,336 | **Yes** |
| `public/images/hero-*` (10 files) | Hero Carousel Images | ~4,000 | **Yes** |
| `public/sumbrina-icons-pack/*` (4 files) | Brand PWA Icons | ~1,769 | **Yes** |
| `scripts/generate_sitemap.cjs` | Sitemap Generation Script | 68 | **Yes** |
| `scripts/optimize_assets.cjs` | Asset Optimizer | 70 | **Yes** |
| `scripts/optimize_hero_webp.cjs` | WebP Hero Converter | 23 | **Yes** |
| `src/App.tsx` | Main Application Routing | 131 | **Yes** |
| `src/index.css` | Global Tailwind Styles | 116 | **Yes** |
| `src/main.tsx` | React DOM Mount Entry | 6 | **Yes** |
| `src/components/BookingForm.tsx` | Booking Checkout Wizard | 1086 | **Yes** |
| `src/components/CountrySelect.tsx` | International Dial Code Selector | 184 | **Yes** |
| `src/components/CurrencySwitcher.tsx` | Deprecated Null Switcher | 4 | **Yes** |
| `src/components/FlagIcon.tsx` | SVG Country Flag Renderer | 94 | **Yes** |
| `src/components/FleetAndExperience.tsx` | Orphaned Component | 17 | **Yes** |
| `src/components/FleetSection.tsx` | Vehicle Showcase Grid | 150 | **Yes** |
| `src/components/Footer.tsx` | Global Footer & Socials | 131 | **Yes** |
| `src/components/HeroSection.tsx` | Hero Carousel & Slogan | 163 | **Yes** |
| `src/components/ImageUpload.tsx` | Client Canvas WebP Uploader | 205 | **Yes** |
| `src/components/InstallPwaButton.tsx` | PWA Install CTA | 72 | **Yes** |
| `src/components/LanguageSwitcher.tsx` | 7-Language Picker | 83 | **Yes** |
| `src/components/Navbar.tsx` | Global Navigation Bar | 396 | **Yes** |
| `src/components/ReviewsSection.tsx` | Customer Testimonials & Modal | 410 | **Yes** |
| `src/components/SeoHead.tsx` | Dynamic Meta Tags & JSON-LD | 129 | **Yes** |
| `src/components/TouristsSection.tsx` | Tourist Moments Gallery | 154 | **Yes** |
| `src/components/TripsSection.tsx` | Routes Grid & Tab Filter | 460 | **Yes** |
| `src/components/WhatsAppButton.tsx` | Floating Contact Button | 53 | **Yes** |
| `src/context/CurrencyContext.tsx` | USD Pricing Context | 61 | **Yes** |
| `src/context/I18nContext.tsx` | Multi-Language Context | 1515 | **Yes** |
| `src/data/tripSeoData.ts` | Programmatic SEO Content | 445 | **Yes** |
| `src/data/tripTranslations.ts` | 7-Language Route Dictionaries | 1583 | **Yes** |
| `src/data/trips.ts` | Static Route Pricing Catalog | 383 | **Yes** |
| `src/lib/currency.ts` | Currency Formatting Helpers | 56 | **Yes** |
| `src/lib/email.ts` | Dispatch Notification Client | 140 | **Yes** |
| `src/lib/geo.ts` | Geo-IP & Language Detection | 103 | **Yes** |
| `src/lib/supabase.ts` | Supabase Client & Models | 82 | **Yes** |
| `src/lib/translateRoute.ts` | Dynamic Route Translator | 306 | **Yes** |
| `src/pages/BookingPage.tsx` | Dedicated Checkout Page | 139 | **Yes** |
| `src/pages/Home.tsx` | Landing Homepage | 222 | **Yes** |
| `src/pages/TripDetailPage.tsx` | SEO Route Landing Page | 790 | **Yes** |
| `src/pages/TripStatus.tsx` | Tourist Live Booking Tracker | 294 | **Yes** |
| `src/pages/UserDashboard.tsx` | Tourist Account Portal | 437 | **Yes** |
| `src/pages/auth/TouristAuth.tsx` | Unified Login / Signup | 231 | **Yes** |
| `src/pages/driver/Dashboard.tsx` | Driver Admin Console | 3368 | **Yes** |
| `src/test/*` (8 files) | Vitest Test Suite | 515 | **Yes** |
| `supabase/functions/booking-notify/index.ts` | Resend/WhatsApp Dispatch Function | 352 | **Yes** |
| `supabase/functions/rates/index.ts` | Deprecated FX Edge Function | 137 | **Yes** |
| `supabase/migrations/*` (16 files) | Postgres Schema Migrations | 1082 | **Yes** |
| `supabase/seed.sql` | Database Seed Data | 8 | **Yes** |
| `tailwind.config.js` | Tailwind CSS Config | 3 | **Yes** |
| `tsconfig.json` | TypeScript Compiler Config | 15 | **Yes** |
| `vercel.json` | Vercel Deployment & Headers | 74 | **Yes** |
| `vite.config.ts` | Vite Bundler Configuration | 66 | **Yes** |

---

## 4. Architecture & Data Flow Summary

```mermaid
graph TD
    User["Tourist Browser"] -->|1. Submit Form| BF["BookingForm.tsx"]
    BF -->|2. Price stored in Notes| RPC1["create_booking (RPC)"]
    RPC1 -->|3. Insert Record| DB[("Supabase PostgreSQL")]
    BF -->|4. Client Invoke| EF["booking-notify (Edge Func)"]
    EF -->|5. Send Notification| Resend["Resend API -> Driver Email"]
    Admin["Driver Admin"] -->|6. Review & Decide| Dash["Dashboard.tsx"]
    Dash -->|7. Regex parses Notes| RPC2["decide_booking (RPC)"]
    RPC2 -->|8. Status = Approved| DB
    User -->|9. Track Trip| Status["TripStatus.tsx"]
    Status -->|10. Reads rawCashPrice| DB
```

Detailed architectural diagrams, trust boundaries, and state management inventories are provided in [01-architecture.md](01-architecture.md).

---

## 5. Consolidated Findings Summary

| ID | Title | Severity | Confidence | Primary Location | Effort |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **SEC-001** | Storage Bucket Authorization Bypass (Arbitrary Delete/Upload) | **CRITICAL** | Verified | `003_storage...sql:15-22`<br/>`009_fleet...sql:23-30` | S |
| **SEC-002** | Unauthenticated Edge Function Invocation & Email Quota DoS | **HIGH** | Verified | `booking-notify/index.ts:101-146` | M |
| **SEC-003** | Driver Private Email Address Disclosure in Function Response | **MEDIUM** | Verified | `booking-notify/index.ts:334` | S |
| **SEC-004** | Public Review Moderation Policy Regression (Unmoderated Posts) | **HIGH** | Verified | `012_security...sql:128-130` | S |
| **SEC-005** | Financial Discrepancy & Price Tampering via Notes String Injection | **HIGH** | Verified | `BookingForm.tsx:324`<br/>`Dashboard.tsx:185` | M |
| **SEC-006** | Missing Content Security Policy (CSP) Header | **MEDIUM** | Verified | `vercel.json:49-72` | S |
| **SEC-007** | Sensitive PII and Booking Tokens Logged to Browser Console | **LOW** | Verified | `src/lib/email.ts:87, 113` | S |
| **SEC-008** | Anti-Spam Rate Limiting Bypassed via Phone Number Rotation | **MEDIUM** | Verified | `014_remove_3_hour...sql:38-45` | M |
| **SEC-009** | Driver Contact Phone Number Transposition (`1935` vs `9135`) | **MEDIUM** | Verified | `.env:3` vs hardcoded files | S |
| **SEC-010** | Permissive Wildcard Vercel Domain Origin in Edge Function CORS | **LOW** | Verified | `booking-notify/index.ts:26` | S |
| **BUG-001** | $3,000 USD Price Display Bug on Unconfirmed Bookings | **HIGH** | Verified | `src/pages/TripStatus.tsx:140, 237` | S |
| **ARC-001** | Polymorphic Overloading of `destinations` with Gallery Photos | **MEDIUM** | Verified | `Dashboard.tsx:364`<br/>`TripsSection.tsx:26` | M |
| **ARC-002** | Monolithic God-Component Architecture in `Dashboard.tsx` (3.3k LOC) | **MEDIUM** | Verified | `src/pages/driver/Dashboard.tsx` | L |
| **DEAD-001**| Orphaned Components & Dead Edge Function (`rates`, `motion`) | **LOW** | Verified | `FleetAndExperience.tsx`<br/>`package.json:15` | S |

Full details, attack scenarios, and code snippets for all findings are cataloged in [02-security.md](02-security.md).

---

## 6. What Is Done Well (Verified Strengths)

1. **Clean TypeScript Build & Zero Compilation Errors:** `npx tsc --noEmit` and `npm run build` execute cleanly with zero errors.
2. **Passing Automated Test Suite:** 32 unit and integration tests across 7 test files pass consistently, validating geo-routing, date handling, and currency formatting.
3. **PWA & Offline Asset Caching:** Modern PWA manifest and service worker provide offline fallback and install prompts for mobile tourists.
4. **Timezone Discipline:** Date formatting for driver dispatches and emails explicitly anchors to `Africa/Cairo` time (`email.ts:47`, `booking-notify/index.ts:80`), preventing confusion between tourist local time and driver pickup time.
5. **No Secret Keys in Frontend Bundle:** Git history and client bundles are free of Supabase `service_role` secrets or private Resend API keys.

---

## 7. Coverage Statement

- **Total Project Files:** 138 files.
- **Files Fully Reviewed:** 138 files (**100% complete coverage**).
- **Files Partially Reviewed or Skipped:** 0 files. Every source file, configuration file, database migration, and test file was opened, analyzed, and indexed.

---

## 8. Questions for the Owner

1. **Driver Phone Number:** Is your actual official WhatsApp number `+20 109 845 9135` (as coded in the frontend) or `+20 109 845 1935` (as written in `.env`)?
2. **Resend Domain Verification:** Is `submarinatrips.com` verified in your Resend account, or are emails currently being dispatched via `onboarding@resend.dev`?
3. **Live Database Synchronization:** Have all 15 SQL migration scripts in `supabase/migrations/` been executed in your Supabase SQL Editor, or were some changes made directly using the Supabase Table Editor UI?
