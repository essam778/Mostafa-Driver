-- ============================================================================
-- Migration 026: Security & Telemetry Hardening
-- Purpose:
--   1. Bound input length for public telemetry and error log tables (including user_agent <= 500).
--   2. Add strict BEFORE INSERT rate-limiting triggers:
--      - public.site_visits: max 120 inserts / 1 minute globally.
--      - public.client_error_logs: max 30 inserts / 1 minute globally.
--   3. Keep existing reviews_prepare() and review auto-publish behavior completely untouched.
-- ============================================================================

BEGIN;

-- ─── 1. SITE VISITS TABLE BOUNDS & RATE LIMITING ────────────────────────────
-- Ensure user_agent column exists on site_visits for consistent telemetry bounds
ALTER TABLE public.site_visits
  ADD COLUMN IF NOT EXISTS user_agent text;

-- Replace permissive anon insert policy with bounded column length checks
DROP POLICY IF EXISTS "anon_insert_site_visits" ON public.site_visits;
CREATE POLICY "anon_insert_site_visits"
  ON public.site_visits
  FOR INSERT
  WITH CHECK (
    char_length(page_path) <= 255 AND
    char_length(country_code) <= 10 AND
    (device_type IS NULL OR char_length(device_type) <= 50) AND
    (user_agent IS NULL OR char_length(user_agent) <= 500)
  );

-- Index for efficient 1-minute window count
CREATE INDEX IF NOT EXISTS idx_site_visits_created_at
  ON public.site_visits (created_at DESC);

-- Rate-limiting trigger function: max 120 inserts per minute globally
CREATE OR REPLACE FUNCTION public.rate_limit_site_visits()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.site_visits
  WHERE created_at > now() - interval '1 minute';

  IF v_count >= 120 THEN
    RAISE EXCEPTION 'Site visits telemetry rate limit exceeded (max 120/min)';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_site_visits() FROM public;
GRANT EXECUTE ON FUNCTION public.rate_limit_site_visits() TO anon, authenticated, service_role;

DROP TRIGGER IF EXISTS trg_rate_limit_site_visits ON public.site_visits;
CREATE TRIGGER trg_rate_limit_site_visits
  BEFORE INSERT ON public.site_visits
  FOR EACH ROW
  EXECUTE FUNCTION public.rate_limit_site_visits();


-- ─── 2. CLIENT ERROR LOGS TABLE BOUNDS & RATE LIMITING ──────────────────────
-- Replace insert policy with comprehensive column bounds (message, stack, page_path, user_agent)
DROP POLICY IF EXISTS "anyone_insert_client_error_logs" ON public.client_error_logs;
CREATE POLICY "anyone_insert_client_error_logs"
  ON public.client_error_logs
  FOR INSERT
  WITH CHECK (
    char_length(message) <= 2000 AND
    (stack IS NULL OR char_length(stack) <= 4000) AND
    (page_path IS NULL OR char_length(page_path) <= 255) AND
    (user_agent IS NULL OR char_length(user_agent) <= 500)
  );

-- Index for efficient 1-minute window count
CREATE INDEX IF NOT EXISTS idx_client_error_logs_created_at
  ON public.client_error_logs (created_at DESC);

-- Rate-limiting trigger function: max 30 inserts per minute globally
CREATE OR REPLACE FUNCTION public.rate_limit_client_error_logs()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
  FROM public.client_error_logs
  WHERE created_at > now() - interval '1 minute';

  IF v_count >= 30 THEN
    RAISE EXCEPTION 'Client error logs rate limit exceeded (max 30/min)';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.rate_limit_client_error_logs() FROM public;
GRANT EXECUTE ON FUNCTION public.rate_limit_client_error_logs() TO anon, authenticated, service_role;

DROP TRIGGER IF EXISTS trg_rate_limit_client_error_logs ON public.client_error_logs;
CREATE TRIGGER trg_rate_limit_client_error_logs
  BEFORE INSERT ON public.client_error_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.rate_limit_client_error_logs();

COMMIT;
