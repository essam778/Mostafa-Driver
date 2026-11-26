# Supabase Migrations Registry

This registry tracks the migration history for the Submarina Trips database (`cfssevntrdspvewbvjfj`).
All migrations are forward-only and executed via the Supabase SQL Editor.

## Applied Migrations

| Migration File | Description | Status |
|---|---|---|
| `001_init.sql` | Initial schema: `destinations`, `bookings`, `driver_profile`, `driver_admins`, basic RLS and triggers | APPLIED live |
| `002_fx_rates.sql` | Currency conversion table `fx_rates` (Dead table, dropped in 022) | SUPERSEDED |
| `002_user_and_fleet_management.sql` | Fleet management, user roles, driver admin checks (shares prefix `002`) | APPLIED live |
| `003_storage_reviews_and_features.sql` | Storage bucket setup, `reviews` table, customer review policies | APPLIED live |
| `004_performance_indexes.sql` | Performance indexes on bookings and destinations queries | APPLIED live |
| `005_booking_notifications.sql` | Notification helpers and status transition tracking | APPLIED live |
| `006_security_hardening.sql` | Hardening RLS policies, security definer search_path sanitization | APPLIED live |
| `007_review_moderation.sql` | Automatic review filtering, profanity/spam detection trigger, hourly rate limits | APPLIED live |
| `008_submarinatrips_schema.sql` | Schema alignment for Submarina Trips branding and routes | APPLIED live |
| `009_fleet_and_tourist_photos.sql` | Fleet photos and tourist review photo storage handling | APPLIED live |
| `010_query_optimization_indexes.sql` | Additional query performance indexes for phone and dates | APPLIED live |
| `011_platform_settings_email.sql` | Platform settings for email dispatch and notifications | APPLIED live |
| `012_security_and_performance_cleanup.sql` | Cleanup of legacy functions and index optimization | APPLIED live |
| `013_fix_anon_rls_and_is_driver_permissions.sql` | Corrects anonymous read RLS and driver permission verification | APPLIED live |
| `014_remove_3_hour_booking_constraint.sql` | Relaxes booking lead time check to accommodate short-notice trips | APPLIED live |
| `015_fleet_tourist_split_and_indexes.sql` | Separate fleet and tourist photo handling | APPLIED live |
| `016_customer_decision_email.sql` | Approval/rejection notification column and tracking | APPLIED live |
| `017_server_side_pricing.sql` | Server-side pricing recalculation and enforcement in `create_booking` | APPLIED live |
| `018_hardening_and_status.sql` | Status tracking, cancelation handling, and cancellation token support | APPLIED live |
| `019_reviews_autopublish.sql` | Automated review moderation trigger, spam heuristics, and booking constraints | APPLIED live |
| `021_cancel_notify.sql` | Customer cancellation tracking column `cancel_notified_at` on bookings | APPLIED live |
| `022_database_alignment.sql` | Drops dead tables `fx_rates` & `gallery_photos`, creates golden `create_booking` and storage policies | APPLIED live |
| `023_booking_turnstile.sql` | Booking abuse protection: `create_booking_secure` (service_role only), revokes direct execute on `create_booking` | PENDING OWNER RUN |
| `024_review_rate_limit_fix.sql` | Review DoS circuit breaker fix (60/hr global, max 2/hr per author, text hash deduplication) | PENDING OWNER RUN |
| `025_ops_analytics_and_security.sql` | Visitor analytics (`site_visits`), client error logs (`client_error_logs`), and 3-hour cancellation cutoff | PENDING OWNER RUN |
| `027_destination_promo_display.sql` | Display-only destination promo anchors and discount badges | PENDING OWNER RUN |
| `028_vehicle_passenger_capacity.sql` | Enforces Sedan/Luxury (3) and HiAce (15) passenger limits | PENDING OWNER RUN |

## Migration Conventions

1. Migrations are strictly forward-only. Never modify or delete previously applied migration files.
2. New schema changes must be written as idempotent SQL scripts (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`).
3. After each new migration is applied live in the Supabase SQL Editor, verify with `ops/db-check.sql`.
