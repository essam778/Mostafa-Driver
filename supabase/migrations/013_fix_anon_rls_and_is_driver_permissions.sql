-- ============================================================================
-- MIGRATION 013: Fix 401 Unauthorized on Destinations and Reviews
-- Resolves PostgREST permission denied on is_driver() for anonymous visitors.
-- Run in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cfssevntrdspvewbvjfj/sql/new
-- ============================================================================

-- 1. Grant EXECUTE on is_driver() to anon & authenticated
-- Safe: returns false when auth.uid() is null (anonymous visitor).
GRANT EXECUTE ON FUNCTION public.is_driver() TO anon, authenticated, service_role;

-- 2. Ensure schema & table SELECT permissions for anon & authenticated
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.destinations TO anon, authenticated;
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT SELECT ON public.driver_profile TO anon, authenticated;

-- 3. Clean and fix policies on DESTINATIONS
DROP POLICY IF EXISTS "public_read_active_destinations" ON public.destinations;
DROP POLICY IF EXISTS "anon_read_active_destinations" ON public.destinations;
DROP POLICY IF EXISTS "authenticated_read_destinations" ON public.destinations;

-- Fast, zero-overhead read for anonymous site visitors
CREATE POLICY "anon_read_active_destinations" ON public.destinations
  FOR SELECT TO anon
  USING (is_active = true);

-- Authenticated users (tourists read active, driver reads all including draft/inactive)
CREATE POLICY "authenticated_read_destinations" ON public.destinations
  FOR SELECT TO authenticated
  USING (is_active = true OR (SELECT public.is_driver()));

-- 4. Clean and fix policies on REVIEWS
DROP POLICY IF EXISTS "public_read_approved_reviews" ON public.reviews;
DROP POLICY IF EXISTS "anon_read_approved_reviews" ON public.reviews;
DROP POLICY IF EXISTS "authenticated_read_reviews" ON public.reviews;

-- Anonymous visitors read approved reviews
CREATE POLICY "anon_read_approved_reviews" ON public.reviews
  FOR SELECT TO anon
  USING (is_approved = true);

-- Authenticated users read approved reviews (driver reads all including pending)
CREATE POLICY "authenticated_read_reviews" ON public.reviews
  FOR SELECT TO authenticated
  USING (is_approved = true OR (SELECT public.is_driver()));

-- 5. Fix DRIVER_PROFILE read policy
DROP POLICY IF EXISTS "public_read_driver_profile" ON public.driver_profile;
CREATE POLICY "public_read_driver_profile" ON public.driver_profile
  FOR SELECT TO anon, authenticated
  USING (true);
