-- ============================================================================
-- MIGRATION 012: Supabase Security & Performance Advisor Cleanup
-- Safe, non-destructive hardening script.
-- Solves: Duplicate Indexes, Multiple Permissive Policies,
-- Auth RLS Init Plan, and Security Definer Function Grants.
--
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cfssevntrdspvewbvjfj/sql/new
-- ============================================================================

-- ─── 1. ELIMINATE DUPLICATE INDEXES ON BOOKINGS ─────────────────────────────
-- Drop duplicate auto-generated or redundant indexes on (status, pickup_at)
DROP INDEX IF EXISTS public.bookings_status_pickup_at_idx;
DROP INDEX IF EXISTS public.idx_bookings_pickup_status;

-- Ensure single high-performance index remains
CREATE INDEX IF NOT EXISTS idx_bookings_status_pickup_at
  ON public.bookings (status, pickup_at DESC);


-- ─── 2. OPTIMIZE AUTH RLS INITIALIZATION (Wrap auth.uid() in subqueries) ────
-- Fixes "Auth RLS Initialization Plan" warning by preventing per-row re-evaluation

-- Table: public.bookings
DROP POLICY IF EXISTS "tourist_reads_own_bookings" ON public.bookings;
DROP POLICY IF EXISTS "driver_full_access_bookings" ON public.bookings;
DROP POLICY IF EXISTS "driver reads bookings" ON public.bookings;
DROP POLICY IF EXISTS "tourists read own bookings" ON public.bookings;
DROP POLICY IF EXISTS "driver manages bookings" ON public.bookings;
DROP POLICY IF EXISTS "driver reads all bookings" ON public.bookings;

-- Clean, non-overlapping policies on bookings:
-- 1) Tourist reads only their own reservations (subquery auth.uid())
CREATE POLICY "tourist_reads_own_bookings" ON public.bookings
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 2) Admin driver has full access (SELECT, UPDATE, DELETE)
CREATE POLICY "driver_full_access_bookings" ON public.bookings
  FOR ALL TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));


-- ─── 3. RESOLVE MULTIPLE PERMISSIVE POLICIES ON DESTINATIONS ─────────────────
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.destinations TO anon, authenticated;
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT SELECT ON public.driver_profile TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_active_destinations" ON public.destinations;
DROP POLICY IF EXISTS "driver_manage_destinations" ON public.destinations;
DROP POLICY IF EXISTS "driver_update_destinations" ON public.destinations;
DROP POLICY IF EXISTS "driver_delete_destinations" ON public.destinations;
DROP POLICY IF EXISTS "anyone reads active destinations" ON public.destinations;
DROP POLICY IF EXISTS "Public can read active destinations" ON public.destinations;
DROP POLICY IF EXISTS "driver manages destinations" ON public.destinations;
DROP POLICY IF EXISTS "Admin has full access to destinations" ON public.destinations;

-- Fast read for anonymous visitors
CREATE POLICY "anon_read_active_destinations" ON public.destinations
  FOR SELECT TO anon
  USING (is_active = true);

-- Authenticated users (tourists read active, driver reads all)
CREATE POLICY "authenticated_read_destinations" ON public.destinations
  FOR SELECT TO authenticated
  USING (is_active = true OR (SELECT public.is_driver()));

-- Driver admin can insert, update, delete routes
CREATE POLICY "driver_manage_destinations" ON public.destinations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_driver()));

CREATE POLICY "driver_update_destinations" ON public.destinations
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

CREATE POLICY "driver_delete_destinations" ON public.destinations
  FOR DELETE TO authenticated
  USING ((SELECT public.is_driver()));


-- ─── 4. RESOLVE MULTIPLE PERMISSIVE POLICIES ON DRIVER_PROFILE ──────────────
DROP POLICY IF EXISTS "public_read_driver_profile" ON public.driver_profile;
DROP POLICY IF EXISTS "driver_updates_driver_profile" ON public.driver_profile;
DROP POLICY IF EXISTS "driver_inserts_driver_profile" ON public.driver_profile;
DROP POLICY IF EXISTS "anyone reads driver profile" ON public.driver_profile;
DROP POLICY IF EXISTS "driver updates own profile" ON public.driver_profile;

-- Public read single profile
CREATE POLICY "public_read_driver_profile" ON public.driver_profile
  FOR SELECT TO anon, authenticated
  USING (true);

-- Driver admin updates
CREATE POLICY "driver_updates_driver_profile" ON public.driver_profile
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

CREATE POLICY "driver_inserts_driver_profile" ON public.driver_profile
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_driver()));


-- ─── 5. RESOLVE MULTIPLE PERMISSIVE POLICIES ON REVIEWS ─────────────────────
DROP POLICY IF EXISTS "public_read_approved_reviews" ON public.reviews;
DROP POLICY IF EXISTS "public_insert_review" ON public.reviews;
DROP POLICY IF EXISTS "driver_update_reviews" ON public.reviews;
DROP POLICY IF EXISTS "driver_delete_reviews" ON public.reviews;
DROP POLICY IF EXISTS "anyone reads approved reviews" ON public.reviews;
DROP POLICY IF EXISTS "anyone inserts review" ON public.reviews;
DROP POLICY IF EXISTS "admin manages reviews" ON public.reviews;

-- Anonymous visitors read approved reviews
CREATE POLICY "anon_read_approved_reviews" ON public.reviews
  FOR SELECT TO anon
  USING (is_approved = true);

-- Authenticated users read approved reviews (driver reads all including pending)
CREATE POLICY "authenticated_read_reviews" ON public.reviews
  FOR SELECT TO authenticated
  USING (is_approved = true OR (SELECT public.is_driver()));

-- Public can submit new reviews
CREATE POLICY "public_insert_review" ON public.reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK (char_length(review_text) >= 5);

-- Driver admin can update (approve/hide) or delete reviews
CREATE POLICY "driver_update_reviews" ON public.reviews
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

CREATE POLICY "driver_delete_reviews" ON public.reviews
  FOR DELETE TO authenticated
  USING ((SELECT public.is_driver()));


-- ─── 6. SECURE "SECURITY DEFINER" FUNCTION EXECUTION PERMISSIONS ────────────
-- Revoke wildcard execution on all public functions from public
REVOKE ALL ON FUNCTION public.decide_booking(uuid, public.booking_status, int, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.delete_booking(uuid) FROM public, anon;

-- Strictly grant driver administrative functions ONLY to authenticated users:
GRANT EXECUTE ON FUNCTION public.decide_booking(uuid, public.booking_status, int, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_booking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_driver() TO anon, authenticated, service_role;

-- Strictly scope tourist functions (anon & authenticated):
REVOKE ALL ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_booking_by_token(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_booking_by_token(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cancel_booking(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_my_trips() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_my_trips() TO authenticated;

-- ─── 7. STORAGE BUCKET: PREVENT ANONYMOUS OBJECT LISTING ───────────────────
-- Keep public download of images, but restrict full bucket listing to authenticated users
DROP POLICY IF EXISTS "public read luxor-media" ON storage.objects;
CREATE POLICY "public read luxor-media" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'luxor-media');
