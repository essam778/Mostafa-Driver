-- Migration 025: Operations Analytics, Client Error Logging & 3-Hour Cancellation Cutoff
-- Purpose:
--   1. Lightweight visitor country analytics (`site_visits` table) with strict RLS.
--   2. Client-side error telemetry (`client_error_logs` table) for frontend crashes.
--   3. Cancellation policy enforcement in `cancel_booking(p_token)`: block self-cancellation within 3 hours of pickup.

BEGIN;

-- ─── 1. SITE VISITS TABLE (Visitor Country Analytics) ─────────────────────────
CREATE TABLE IF NOT EXISTS public.site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL DEFAULT 'XX',
  page_path text NOT NULL,
  device_type text DEFAULT 'desktop',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_insert_site_visits" ON public.site_visits;
CREATE POLICY "anon_insert_site_visits"
  ON public.site_visits
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "driver_select_site_visits" ON public.site_visits;
CREATE POLICY "driver_select_site_visits"
  ON public.site_visits
  FOR SELECT
  USING (is_driver());

GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT SELECT ON public.site_visits TO authenticated;

CREATE INDEX IF NOT EXISTS idx_site_visits_created_at
  ON public.site_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_country
  ON public.site_visits (country_code, created_at DESC);


-- ─── 2. CLIENT ERROR LOGS TABLE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.client_error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  stack text,
  page_path text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.client_error_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anyone_insert_client_error_logs" ON public.client_error_logs;
CREATE POLICY "anyone_insert_client_error_logs"
  ON public.client_error_logs
  FOR INSERT
  WITH CHECK (char_length(message) <= 2000);

DROP POLICY IF EXISTS "driver_manage_client_error_logs" ON public.client_error_logs;
CREATE POLICY "driver_manage_client_error_logs"
  ON public.client_error_logs
  FOR ALL
  USING (is_driver())
  WITH CHECK (is_driver());

GRANT INSERT ON public.client_error_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.client_error_logs TO authenticated;

CREATE INDEX IF NOT EXISTS idx_client_error_logs_created_at
  ON public.client_error_logs (created_at DESC);


-- ─── 3. CANCEL BOOKING RPC WITH 3-HOUR CUTOFF ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.cancel_booking(p_token uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings
  WHERE public_token = p_token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_booking.status NOT IN ('pending', 'approved') THEN
    RAISE EXCEPTION 'Booking is already %', v_booking.status;
  END IF;

  -- Enforce 3-hour cancellation cutoff before scheduled pickup
  IF v_booking.pickup_at <= now() + interval '3 hours' THEN
    RAISE EXCEPTION 'Trips cannot be cancelled online within 3 hours of scheduled pickup. Please contact Captain Mostafa directly on WhatsApp.';
  END IF;

  UPDATE public.bookings
  SET status = 'cancelled'
  WHERE public_token = p_token;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_booking(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO anon, authenticated;

COMMIT;
