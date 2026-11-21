# 04 - Database, RLS & Supabase Audit: Luxor Rides / Submarina Trips

**Target System:** Luxor Rides (`submarinatrips.com`)  
**Auditor:** Principal Database Architect & Supabase Specialist  
**Date:** November 2026  
**Scope:** PostgreSQL Schema, Column Constraints, Indexes, Row Level Security Policies, RPC Security Definer Functions, Storage Buckets

---

## 1. Table-by-Table Database Architecture Review

### Table: `public.bookings`
- **Purpose:** Primary transaction ledger for private ride bookings.
- **RLS Enabled:** **Yes** (Verified in `001_init.sql` & `012_security_and_performance_cleanup.sql`).
- **Columns & Data Types:**
  - `id`: `uuid primary key default gen_random_uuid()`
  - `public_token`: `uuid not null default gen_random_uuid() unique`
  - `destination_id`: `uuid references destinations(id) on delete set null`
  - `user_id`: `uuid references auth.users(id) on delete set null`
  - `pickup_location`, `dropoff_location`: `text not null`
  - `pickup_at`: `timestamptz not null`
  - `passengers`: `int not null check (passengers between 1 and 15)`
  - `bags`: `int not null check (bags between 0 and 15)`
  - `guest_name`, `guest_phone`: `text not null`
  - `guest_email`: `text` (optional)
  - `notes`: `text` (overloaded with bracketed metadata)
  - `est_price_egp`: `int` (Legacy price column)
  - `final_price_egp`: `int` (Confirmed cash price, currently storing USD integers!)
  - `status`: `public.booking_status not null default 'pending'` (enum: `pending`, `approved`, `rejected`, `cancelled`)
  - `driver_note`: `text`
  - `notified_at`: `timestamptz`
  - `created_at`: `timestamptz not null default now()`
  - Columns added in `008_submarinatrips_schema.sql`: `vehicle_type` (text), `trip_type` (text), `price_usd` (numeric(10,2)), `category` (text).
- **Critical Schema Flaws Found:**
  1. **Currency Semantics Corruption:** The database column is named `final_price_egp` and `est_price_egp`. In `Dashboard.tsx:288`, the driver enters `finalPrice` in USD (e.g. 53), which is passed into `decide_booking(p_final_price_egp => 53)`. As a result, the column `final_price_egp` actually stores US Dollars for modern bookings, but legacy records and destinations store Egyptian Pounds (e.g. 1200 or 3000).
  2. **Data Model Mismatch with `create_booking`:** Migration 008 added `vehicle_type`, `trip_type`, and `price_usd`, but `create_booking` RPC (`014_remove_3_hour_booking_constraint.sql`) does not populate them, leaving them `NULL` for every new booking!
- **Active RLS Policies:**
  - `tourist_reads_own_bookings`: `FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()))`
  - `driver_full_access_bookings`: `FOR ALL TO authenticated USING ((SELECT public.is_driver())) WITH CHECK ((SELECT public.is_driver()))`
- **Evaluation:** Anonymous users cannot select from `bookings` directly. Public tracking is handled safely via `get_booking_by_token(p_token)` RPC.

---

### Table: `public.destinations`
- **Purpose:** Route catalog AND (incorrectly) image gallery storage.
- **RLS Enabled:** **Yes** (Verified in `012` and `013`).
- **Columns & Data Types:**
  - `id`: `uuid primary key default gen_random_uuid()`
  - `slug`: `text not null unique`
  - `name`: `text not null`
  - `description`: `text`
  - `image_url`: `text`
  - `est_price_egp`: `int`
  - `price_usd`, `luxury_price_usd`, `hiace_price_usd`, `roundtrip_price_usd`: `numeric(10,2)`
  - `pickup_default`, `dropoff_default`, `duration`, `distance`, `category`, `tag`, `badge`: `text`
  - `allow_roundtrip`: `boolean default false`
  - `is_active`: `boolean not null default true`
  - `translations`: `jsonb`
  - `sort_order`, `display_order`: `int default 0`
- **Critical Schema Flaws Found:**
  - **Polymorphic Anti-Pattern:** Storing tourist and fleet showcase photos as rows in `destinations` with dummy titles and null route columns violates 3rd Normal Form (3NF) and requires all route queries to filter `slug NOT ILIKE 'tourist-photo-%'`.
- **Active RLS Policies:**
  - `anon_read_active_destinations`: `FOR SELECT TO anon USING (is_active = true)`
  - `authenticated_read_destinations`: `FOR SELECT TO authenticated USING (is_active = true OR (SELECT public.is_driver()))`
  - `driver_manage_destinations`: `FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_driver()))`
  - `driver_update_destinations`: `FOR UPDATE TO authenticated USING ((SELECT public.is_driver())) WITH CHECK ((SELECT public.is_driver()))`
  - `driver_delete_destinations`: `FOR DELETE TO authenticated USING ((SELECT public.is_driver()))`
- **Evaluation:** RLS is correctly locked down for drivers on write operations.

---

### Table: `public.reviews`
- **Purpose:** Customer social proof testimonials and ratings.
- **RLS Enabled:** **Yes**.
- **Columns & Data Types:**
  - `id`: `uuid primary key default gen_random_uuid()`
  - `guest_name`: `text not null check (char_length(guest_name) between 2 and 100)`
  - `guest_country`, `guest_flag`, `trip_route`: `text not null`
  - `rating`: `int not null check (rating between 1 and 5)`
  - `review_text`: `text not null check (char_length(review_text) between 5 and 1000)`
  - `is_verified`: `boolean not null default true` (in 003) / `default false` (in 007)
  - `is_approved`: `boolean not null default true` (in 003) / `default false` (in 007)
  - `created_at`: `timestamptz not null default now()`
- **Critical Security Flaws Found:**
  - **Unmoderated Review Insertion:** Migration `012_security_and_performance_cleanup.sql:128-130` created `public_insert_review` without requiring `is_approved = false`. Any client can pass `is_approved: true` and publish live testimonials immediately without driver review (see [SEC-004]).
- **Active RLS Policies:**
  - `anon_read_approved_reviews`: `FOR SELECT TO anon USING (is_approved = true)`
  - `authenticated_read_reviews`: `FOR SELECT TO authenticated USING (is_approved = true OR (SELECT public.is_driver()))`
  - `public_insert_review`: `FOR INSERT TO anon, authenticated WITH CHECK (char_length(review_text) >= 5)` *(Flawed)*
  - `driver_update_reviews`: `FOR UPDATE TO authenticated USING ((SELECT public.is_driver())) WITH CHECK ((SELECT public.is_driver()))`
  - `driver_delete_reviews`: `FOR DELETE TO authenticated USING ((SELECT public.is_driver()))`

---

### Table: `public.driver_profile`
- **Purpose:** Single-row profile configuration holding driver name, phone, email, bio, car model, and rating.
- **RLS Enabled:** **Yes**.
- **Columns:** `id`, `name`, `title`, `photo_url`, `bio`, `phone`, `email`, `experience_years`, `car_model`, `rating`, `reviews_count`, `is_available`, `updated_at`.
- **Observations:**
  - Table lacks a constraint enforcing a single row (e.g. `check (id = '00000000-0000-0000-0000-000000000001')` or a single-row trigger). If multiple rows are inserted, `.limit(1).maybeSingle()` in the frontend may return non-deterministic driver details.
- **Active RLS Policies:**
  - `public_read_driver_profile`: `FOR SELECT TO anon, authenticated USING (true)`
  - `driver_updates_driver_profile`: `FOR UPDATE TO authenticated USING ((SELECT public.is_driver())) WITH CHECK ((SELECT public.is_driver()))`

---

## 2. PostgreSQL Security Definer RPC Review

| RPC Name | Defined In | Language | Security Context | Granted To | Vulnerabilities / Risks |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public.is_driver()` | `001_init.sql` / `012` | PL/pgSQL | `SECURITY DEFINER` | `anon, authenticated` | Safe. Checks `auth.uid()` against driver UUID or metadata. Returns `false` for anonymous visitors. |
| `public.create_booking(...)` | `014_remove_3_hour...sql` | PL/pgSQL | `SECURITY DEFINER` | `anon, authenticated` | **High Risk:** Does not insert `vehicle_type`, `trip_type`, or `price_usd`. Phone rate-limiting bypassable via number cycling. |
| `public.get_booking_by_token(uuid)` | `001_init.sql` | PL/pgSQL | `SECURITY DEFINER` | `anon, authenticated` | Safe. Queries single booking matching secret `public_token`. Prevents bulk enumeration. |
| `public.cancel_booking(uuid)` | `001_init.sql` | PL/pgSQL | `SECURITY DEFINER` | `anon, authenticated` | Safe. Only allows cancellation if booking is still `'pending'`. |
| `public.decide_booking(...)` | `001_init.sql` / `012` | PL/pgSQL | `SECURITY DEFINER` | `authenticated` (restricted in 012) | Verified safe authorization: Explicitly calls `if not is_driver() then raise exception` inside function body. |
| `public.delete_booking(uuid)` | `003` / `012` | PL/pgSQL | `SECURITY DEFINER` | `authenticated` (restricted in 012) | Verified safe authorization: Explicitly calls `if not is_driver() then raise exception`. |
| `public.get_my_trips()` | `002_user...sql` / `012`| PL/pgSQL | `SECURITY DEFINER` | `authenticated` | Safe. Queries bookings where `user_id = auth.uid()`. |

---

## 3. Storage Bucket Security Review (`luxor-media`)

- **Bucket Configuration:** `public = true` (objects are accessible via public CDN URLs).
- **File Size Limit:** 10,485,760 bytes (10 MB).
- **MIME Type Allowlist:** `['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']`.
- **Storage Policies Status:**
  - **Public Read:** Safe (Public images needed for website).
  - **Upload / Update / Delete:** **CRITICAL VULNERABILITY** (see [SEC-001]). Allows any authenticated user (or public in migration 009) to delete or overwrite all images.

---

## 4. Supabase Dashboard Verification Checklist (`UNVERIFIED` in Live DB)

Because migrations in source code may differ from what was executed in the live Supabase project (`cfssevntrdspvewbvjfj`), the owner must manually verify the following items:

1. **Verify Storage RLS Policies:**
   - **Path:** Supabase Dashboard -> Storage -> Configuration -> Policies -> Bucket `luxor-media`.
   - **Check:** Ensure there are NO policies named `"authenticated upload luxor-media"` or `"authenticated delete luxor-media"` with `USING (true)` or `CHECK (bucket_id = 'luxor-media')`.
2. **Verify Review Insertion Policy:**
   - **Path:** Supabase Dashboard -> Database -> Policies -> Table `reviews`.
   - **Check:** Look at policy `public_insert_review`. Does it check `is_approved = false`? If not, run fix from SEC-004.
3. **Verify Edge Function Secrets:**
   - **Path:** Supabase Dashboard -> Edge Functions -> `booking-notify` -> Secrets.
   - **Check:** Verify `RESEND_API_KEY` is present and active. Verify `DRIVER_EMAIL` is set to `sumbrina.tours@gmail.com` or `essamhishamhassn@gmail.com`.
4. **Verify Driver Admin Account:**
   - **Path:** Supabase Dashboard -> Authentication -> Users.
   - **Check:** Find the driver's email account. In User Metadata or `driver_profile` table, verify the user has the driver role assigned.
5. **Verify Postgres Extensions:**
   - **Path:** Supabase Dashboard -> Database -> Extensions.
   - **Check:** Check if `pg_net` and `pgcrypto` are enabled.
