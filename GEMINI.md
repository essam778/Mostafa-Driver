# Strict Engineering & Design Rules (Mandatory for Every Task)

You MUST obey every rule below on every prompt without exception.

## 1. UI, CSS & Zero Unstyled Elements
- **NEVER render raw or unstyled HTML form elements** (`<select>`, `<input>`, `<textarea>`, `<button>`). Every `<select>` MUST use `appearance-none`, custom Tailwind styling (border, padding, rounded corners, background, focus ring, dark/light contrast), and a positioned `lucide-react` chevron icon (`pointer-events-none`).
- **NO stray characters, garbled symbols, or decorative emojis in UI code:** Use `lucide-react` icons for all UI indicators (Wi-Fi, arrows, checkmarks, calendars, alerts). Never inject raw Unicode emojis into component markup (keep country flags strictly inside i18n locale data).
- **NO raw URLs displayed as text:** Anchor tags (`<a>`) must wrap clean, human-readable text (e.g., `Essam Hisham`), never raw `https://...` strings.
- **Lightweight Performance:** Avoid heavy animation libraries; prioritize fast load times, clean Tailwind transitions, and properly sized images.

## 2. Responsive Layout (Laptop & Mobile 360px) & 7-Language RTL/LTR
- **Zero Horizontal Overflow:** Every component and page MUST render cleanly from **360px mobile screens** up to **1440px+ desktop** with zero horizontal scrolling (`min-w-0`, `flex-wrap`, `break-words`, responsive grid columns).
- **All 7 Locales Together:** Whenever adding or changing any UI text, update all 7 locales (`en`, `ar`, `de`, `fr`, `es`, `it`, `zh`) in the same commit.
- **Strict RTL & LTR Parity:** Arabic (`ar`) runs in `dir="rtl"` and all other 6 languages run in `dir="ltr"`. Use logical spacing (`ms-`, `me-`, `ps-`, `pe-`) instead of hardcoded `ml-`/`mr-`, and force `dir="ltr"` on phone numbers, USD prices, and Latin brand names.

## 3. Core Architecture & Business Logic Invariants (DO NOT BREAK)
- **Reviews Auto-Publish:** Keep `public.reviews_prepare()` auto-publishing clean tourist reviews (`is_approved = true` when passing profanity/link/spam checks). NEVER change reviews to require manual approval before appearing on the site.
- **Booking Resilience & Slow-Network Fallback:** Keep the 6-second Cloudflare Turnstile fallback (honeypot + `elapsedMs` + rate-limit) in `BookingForm.tsx` and `create-booking-secure` so slow mobile/roaming connections never block a tourist from booking.
- **Anti-Duplicate Idempotency:** Keep the synchronous `useRef` submit lock in `BookingForm.tsx` and the 90-second duplicate-booking guard in `create-booking-secure` so double-taps never trigger duplicate bookings or emails.
- **Security Hardening:** Keep `booking-notify` restricted to `SUPABASE_SERVICE_ROLE_KEY` or verified `driver_admins` JWTs. Keep telemetry rate-limiting triggers (`site_visits` 120/min, `client_error_logs` 30/min) intact.
- **Database Schema Synchronization:** Whenever creating a new SQL migration (`supabase/migrations/02X_*.sql`), update `supabase/FULL_SCHEMA.sql` to match it, and ALWAYS print the complete SQL migration in your final response so it can be executed in the Supabase SQL Editor.

## 4. Git Hygiene & Mandatory Quality Gates
- **Clean Repository:** Always create a new feature/fix branch from `origin/master`. Never leave temporary audit/lighthouse JSON files (`baseline_*.json`, `after_*.json`) or untracked clutter in the workspace.
- **4 Mandatory Quality Gates:** Never mark a task complete until ALL FOUR commands pass with zero errors:
  1. `npx tsc --noEmit`
  2. `npm run lint`
  3. `npm test -- --run`
  4. `npm run build`
