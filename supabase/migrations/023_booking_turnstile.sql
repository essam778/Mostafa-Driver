-- Migration 023: Booking abuse protection (Turnstile & create_booking_secure)
-- Purpose:
--   1. Create `create_booking_secure` with exact server-side pricing and validation
--      matching the golden `create_booking` RPC, plus `p_user_id uuid default null` parameter.
--   2. Restrict `create_booking_secure` execution strictly to `service_role`.
--   3. Revoke execute privileges on legacy `create_booking` from anon and authenticated users
--      so all booking submissions must go through Cloudflare Turnstile verification Edge Function.

BEGIN;

CREATE OR REPLACE FUNCTION public.create_booking_secure(
  p_destination  uuid,
  p_pickup       text,
  p_dropoff      text,
  p_pickup_at    timestamptz,
  p_passengers   int,
  p_bags         int,
  p_name         text,
  p_phone        text,
  p_email        text,
  p_notes        text,
  p_vehicle_type text default null,
  p_trip_type    text default null,
  p_user_id      uuid default null
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token    uuid;
  v_vehicle  text;
  v_trip     text;
  v_price    numeric;
  v_category text;
  d          destinations%rowtype;
BEGIN
  -- Pickup time: allow 15 minutes clock skew in past, up to 12 months in future
  IF p_pickup_at < now() - interval '15 minutes' THEN
    RAISE EXCEPTION 'Pickup time cannot be in the past';
  END IF;

  IF p_pickup_at > now() + interval '12 months' THEN
    RAISE EXCEPTION 'Pickup time cannot be more than 12 months in the future';
  END IF;

  -- Capacity constraints (Spec S5)
  IF p_passengers IS NULL OR p_passengers < 1 OR p_passengers > 15 THEN
    RAISE EXCEPTION 'Invalid number of passengers (1-15 allowed)';
  END IF;

  IF p_bags IS NOT NULL AND (p_bags < 0 OR p_bags > 15) THEN
    RAISE EXCEPTION 'Invalid number of bags (0-15 allowed)';
  END IF;

  -- Text boundary constraints (Spec S5)
  IF char_length(trim(coalesce(p_name, ''))) < 2 OR char_length(trim(coalesce(p_name, ''))) > 100 THEN
    RAISE EXCEPTION 'Guest name must be between 2 and 100 characters';
  END IF;

  IF char_length(trim(coalesce(p_phone, ''))) < 6 OR char_length(trim(coalesce(p_phone, ''))) > 30 THEN
    RAISE EXCEPTION 'Guest phone must be between 6 and 30 characters';
  END IF;

  IF p_email IS NOT NULL AND char_length(trim(p_email)) > 254 THEN
    RAISE EXCEPTION 'Guest email must not exceed 254 characters';
  END IF;

  IF char_length(trim(coalesce(p_pickup, ''))) < 1 OR char_length(trim(coalesce(p_pickup, ''))) > 200 THEN
    RAISE EXCEPTION 'Pickup location must be between 1 and 200 characters';
  END IF;

  IF char_length(trim(coalesce(p_dropoff, ''))) < 1 OR char_length(trim(coalesce(p_dropoff, ''))) > 200 THEN
    RAISE EXCEPTION 'Dropoff location must be between 1 and 200 characters';
  END IF;

  IF p_notes IS NOT NULL AND char_length(p_notes) > 1000 THEN
    RAISE EXCEPTION 'Notes must not exceed 1000 characters';
  END IF;

  -- Rate limit: max 10 bookings per hour per phone
  IF (
    SELECT count(*) FROM bookings
    WHERE guest_phone = trim(p_phone)
      AND created_at > now() - interval '1 hour'
  ) >= 10 THEN
    RAISE EXCEPTION 'Too many requests. Please try again later';
  END IF;

  -- Vehicle & Trip types normalization
  v_vehicle := lower(nullif(trim(p_vehicle_type), ''));
  IF v_vehicle IS NULL THEN
    v_vehicle := lower(substring(coalesce(p_notes, '') from 'Vehicle:\s*([A-Za-z]+)'));
  END IF;
  v_vehicle := coalesce(v_vehicle, 'sedan');

  v_trip := lower(nullif(trim(p_trip_type), ''));
  IF v_trip IS NULL THEN
    v_trip := lower(substring(coalesce(p_notes, '') from 'Trip:\s*([A-Za-z-]+)'));
  END IF;
  v_trip := coalesce(v_trip, 'one-way');

  IF v_vehicle NOT IN ('sedan', 'luxury', 'hiace') THEN
    RAISE EXCEPTION 'Invalid vehicle type';
  END IF;

  IF v_trip NOT IN ('one-way', 'round-trip') THEN
    RAISE EXCEPTION 'Invalid trip type';
  END IF;

  -- Server-side pricing strictly from destinations catalog
  IF p_destination IS NOT NULL THEN
    SELECT * INTO d FROM destinations WHERE id = p_destination AND is_active;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'This route is not available';
    END IF;

    IF coalesce(d.per_person_price_usd, 0) > 0 THEN
      v_price := d.per_person_price_usd * p_passengers;
    ELSE
      v_price := CASE
        WHEN v_vehicle = 'sedan'  AND v_trip = 'round-trip' THEN d.roundtrip_price_usd
        WHEN v_vehicle = 'sedan'                            THEN d.price_usd
        WHEN v_vehicle = 'luxury' AND v_trip = 'round-trip' THEN d.luxury_roundtrip_price_usd
        WHEN v_vehicle = 'luxury'                           THEN d.luxury_price_usd
        WHEN v_vehicle = 'hiace'  AND v_trip = 'round-trip' THEN d.hiace_roundtrip_price_usd
        ELSE d.hiace_price_usd
      END;

      IF coalesce(v_price, 0) <= 0 THEN
        RAISE EXCEPTION 'This vehicle or trip type is not available on this route';
      END IF;
    END IF;

    v_category := d.category;
  END IF;

  -- Insert booking record using explicit p_user_id
  INSERT INTO bookings (
    destination_id, pickup_location, dropoff_location, pickup_at,
    passengers, bags, guest_name, guest_phone, guest_email, notes,
    vehicle_type, trip_type, price_usd, est_price_egp, category, user_id
  ) VALUES (
    p_destination, trim(p_pickup), trim(p_dropoff), p_pickup_at,
    p_passengers, coalesce(p_bags, 0), trim(p_name), trim(p_phone),
    nullif(trim(p_email), ''), nullif(trim(p_notes), ''),
    v_vehicle, v_trip, v_price,
    CASE WHEN v_price IS NULL THEN NULL ELSE round(v_price)::int END,
    coalesce(v_category, 'intercity'), p_user_id
  )
  RETURNING public_token INTO v_token;

  RETURN v_token;
END;
$$;

-- Secure access privileges: service_role ONLY for create_booking_secure
REVOKE ALL ON FUNCTION public.create_booking_secure(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_secure(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text, uuid) TO service_role;

-- Revoke execution of legacy create_booking from anon and authenticated (kept for rollback)
REVOKE EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) FROM anon, authenticated, PUBLIC;

COMMIT;

-- ─── ROLLBACK INSTRUCTIONS (Rule 7.1) ─────────────────────────────────────────
-- To revert migration 023:
-- BEGIN;
-- GRANT EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) TO anon, authenticated;
-- DROP FUNCTION IF EXISTS public.create_booking_secure(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text, uuid);
-- COMMIT;
