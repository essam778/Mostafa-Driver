# Luxor Rides Audit Report

Date: 2026-11-14
Project: Luxor Rides

## Executive Summary

This project is a well-structured React + Vite + TypeScript + Supabase travel-booking app with a clear separation between public booking flows, tourist account pages, and driver administration. The frontend is clean and organized, and the core business flow is understandable and coherent.

Overall status: Mostly healthy, but not fully production-ready as-is.

### Final verdict
- Frontend: Good structure, largely clean implementation
- Backend/Edge functions: Functional and reasonably secure when configured correctly
- Database schema: Consistent with app logic and RLS design
- Security: Good baseline, but there are a few material hardening gaps
- Production readiness: Acceptable after improvements, not fully "all clear"

---

## 1) Frontend Review

### Strengths
- Clear feature separation across pages and components.
- Routing structure is straightforward and sensible.
- Currency integration is implemented well and uses a local cache to smooth UX.
- The public booking flow is understandable and user-friendly.
- Driver/admin dashboard is functional and includes confirmation workflows.
- The app uses Vite and modern React patterns with lazy loading for heavy sections.

### Observations
- The frontend depends heavily on Supabase environment variables. Those are correctly kept in the Vite client environment only for the public anon key.
- The app does not have a formal test suite, so runtime regressions are only caught through manual validation and build checks.
- Some flows assume that the Supabase database and edge functions are already deployed and configured correctly.

### Status
- Pass with minor caveats.

---

## 2) Backend / Edge Function Review

### a) Rates function
File: [supabase/functions/rates/index.ts](supabase/functions/rates/index.ts)

Assessment:
- Good use of a server-side Supabase client with service-role access.
- Uses a 24h cache in `fx_rates` to reduce API usage.
- Falls back to cached data when the upstream provider fails.
- Returns stale data with proper fallback behavior.

Strengths:
- Secret keys are not exposed to the browser.
- CORS is configurable with `SITE_ORIGIN` and defaults to `*` only when not configured.

Issues / risks:
- `SITE_ORIGIN` defaults to `*`, which is permissive and not ideal for production.
- If the upstream API is unavailable, stale cached rates may still be shown; this is acceptable but should be explicitly documented.

Status:
- Good, mostly production safe.

### b) Booking notification function
File: [supabase/functions/booking-notify/index.ts](supabase/functions/booking-notify/index.ts)

Assessment:
- Correctly uses service-role access to read and update booking state.
- Uses an idempotent pattern via `notified_at` to avoid duplicate notifications.
- Supports both template-based and plain-text WhatsApp messages.
- Validates token, checks booking existence, and avoids duplicate sends.

Strengths:
- This is a solid server-side integration pattern.
- It avoids sending multiple messages for the same booking.

Issues / risks:
- It uses `SITE_ORIGIN` and `SITE_URL` carefully, but `SITE_URL` is still optional; if omitted, the status URL field is empty.
- The template mode depends on correct WhatsApp template configuration; without it the function falls back to plain text, which is acceptable but less reliable.

Status:
- Good, functional, and deployment-ready with correct secrets.

---

## 3) Database Review

### Schema alignment
The schema maps well to the app’s actual usage:
- `driver_admins` enables admin gating via `is_driver()`
- `bookings` holds the booking lifecycle and statuses
- `destinations` matches the trip catalog used by the frontend
- `driver_profile` matches the driver identity and branded content
- `reviews` matches the public testimonials section
- `fx_rates` is used by the rates edge function

The schema is consistent with the app logic and frontend types defined in [src/lib/supabase.ts](src/lib/supabase.ts).

### Migrations review
Relevant files:
- [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql)
- [supabase/migrations/002_user_and_fleet_management.sql](supabase/migrations/002_user_and_fleet_management.sql)
- [supabase/migrations/003_storage_reviews_and_features.sql](supabase/migrations/003_storage_reviews_and_features.sql)
- [supabase/migrations/004_performance_indexes.sql](supabase/migrations/004_performance_indexes.sql)
- [supabase/migrations/005_booking_notifications.sql](supabase/migrations/005_booking_notifications.sql)

Assessment:
- Migration structure is logical and layered.
- The project clearly expects DB migrations to be executed in order.
- There is a necessary dependency between the earlier base migration and later user-account / profile changes.

Important issue:
- If a database is initialized only with the old base migration, the app will miss the later fields and functions used by the frontend.
- This is a deployment discipline problem, not a fundamental schema issue.

Status:
- Good schema, but migration order and deployment discipline must be strictly followed.

---

## 4) Security Review

### Strong points
- RLS is enabled on protected tables.
- `bookings` is not directly writable by tourists; writes go through functions.
- The app does not expose the service role key to the frontend.
- Local environment secrets are documented correctly as not to be placed in `.env` or `VITE_` variables.
- The admin/driver check is implemented as a function, which is a good pattern.
- The edge functions are server-side and protect sensitive credentials.

### Material issue found and fixed
File: [supabase/migrations/002_user_and_fleet_management.sql](supabase/migrations/002_user_and_fleet_management.sql)

The function `create_booking` previously accepted an optional `p_user_id` and did:

```sql
v_effective_user := coalesce(p_user_id, auth.uid());
```

This created an unsafe trust boundary because the caller could potentially supply a different `user_id` value. That is now fixed by migration [supabase/migrations/006_security_hardening.sql](supabase/migrations/006_security_hardening.sql), which removes the old signature and recreates `create_booking` so it derives `user_id` only from `auth.uid()` and leaves it null for anonymous guests.

### Additional security hardening suggestions
- Restrict `SITE_ORIGIN` to the exact production domain instead of allowing `*`.
- Ensure a real admin/driver verification model is enforced in production rather than relying only on user metadata or UI checks.
- Consider writing a stricter booking invariant for `user_id` assignment in the DB function.
- Add a server-side verification that the `guest_phone` is valid and clean before processing.
- Consider rate limit and abuse checks beyond phone-based hourly limits if the site grows.

### Status
- Security baseline is good, but one material trust-boundary issue exists in the booking creation function.

---

## 5) Verified Evidence

I verified the project with fresh checks:

1. Build validation
   Command run: `npm run build`
   Result: successful production build completed

2. Security audit
   Command run: `npm audit --json`
   Result: 0 vulnerabilities found

These checks are important because a project can look correct on paper but still fail in production or carry vulnerable dependencies.

---

## 6) Final Assessment

### Good
- App purpose is clear
- Frontend is well organized
- Database design is coherent and aligned to features
- RLS and server-side secret handling are mostly good
- Build is succeeding
- Dependency audit is clean after the earlier package upgrade

### Not fully clean
- There is one real security concern around trusting a client-supplied `p_user_id` in the booking function
- Production hardening should include cors restriction and tighter trust boundaries

### Recommended priority actions
1. Fix the `p_user_id` trust issue in the SQL function.
2. Restrict `SITE_ORIGIN` to a real production domain.
3. Confirm that all Supabase migrations are applied in the correct order in production.
4. Validate the WhatsApp edge function in a live environment before launch.
5. Add a small automated test or smoke-test layer for critical flows.

---

## Conclusion

The project is not “all bad,” and it is not “all perfect” either.
It is a solid MVP with a clean architecture and a reasonably secure foundation, but it still needs targeted hardening before calling it fully production-safe.

The biggest remaining issue is the trust-boundary problem in the booking creation function, and the second important item is to limit CORS to the real domain instead of defaulting to `*`.
