-- ============================================================================
-- Migration 022: Database Alignment (Phase 2)
-- 1. Drops dead table fx_rates
-- 2. Drops dead table gallery_photos (per Decision Rule 3: master code does not read it)
-- 3. Ensures bookings.cancel_notified_at column exists
-- 4. Recreates golden create_booking function:
--    - Per-phone rate limit (10 / hour)
--    - Passenger cap 1..15, bags 0..15, pickup window validation
--    - Text lengths validation (name 2..100, phone 6..30, pickup/dropoff 1..200, notes <= 1000)
--    - Strict server-side pricing from destinations table
--    - security definer with set search_path = public
--    - Execution granted to anon and authenticated
-- 5. Hardens storage bucket luxor-media limits and restricts write policies strictly to drivers
-- ============================================================================

BEGIN;

-- ─── 1. DEAD TABLES CLEANUP ─────────────────────────────────────────────────
DROP TABLE IF EXISTS public.fx_rates CASCADE;
DROP TABLE IF EXISTS public.gallery_photos CASCADE;


-- ─── 2. BOOKINGS CANCEL NOTIFIED COLUMN ─────────────────────────────────────
ALTER TABLE IF EXISTS public.bookings
  ADD COLUMN IF NOT EXISTS cancel_notified_at timestamptz DEFAULT NULL;


-- ─── 3. GOLDEN CREATE_BOOKING FUNCTION ──────────────────────────────────────
DROP FUNCTION IF EXISTS public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text);

CREATE OR REPLACE FUNCTION public.create_booking(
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
  p_trip_type    text default null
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

  -- Insert booking record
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
    coalesce(v_category, 'intercity'), auth.uid()
  )
  RETURNING public_token INTO v_token;

  RETURN v_token;
END;
$$;

REVOKE ALL ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) TO anon, authenticated;


-- ─── 4. STORAGE BUCKET LIMITS & POLICIES ─────────────────────────────────────
-- Enforce 10MB limit and allowed image MIME types on luxor-media
UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
WHERE id = 'luxor-media';

-- Clean legacy & conflicting policies
DROP POLICY IF EXISTS "public read luxor-media" ON storage.objects;
DROP POLICY IF EXISTS "authenticated upload luxor-media" ON storage.objects;
DROP POLICY IF EXISTS "authenticated update luxor-media" ON storage.objects;
DROP POLICY IF EXISTS "authenticated delete luxor-media" ON storage.objects;
DROP POLICY IF EXISTS "allow uploads to luxor-media" ON storage.objects;
DROP POLICY IF EXISTS "driver_insert_luxor_media" ON storage.objects;
DROP POLICY IF EXISTS "driver_update_luxor_media" ON storage.objects;
DROP POLICY IF EXISTS "driver_delete_luxor_media" ON storage.objects;

-- Apply 4 golden storage policies:
-- Public can read photos, but ONLY verified drivers can insert, update, or delete.
CREATE POLICY "public read luxor-media"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'luxor-media');

CREATE POLICY "driver_insert_luxor_media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

CREATE POLICY "driver_update_luxor_media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()))
  WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

CREATE POLICY "driver_delete_luxor_media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

NOTIFY pgrst, 'reload schema';

COMMIT;

-- ============================================================================
-- ROLLBACK SCRIPT (commented out)
-- Run the statements below to undo this migration:
--
-- BEGIN;
--
-- -- 1. Revert storage policies to previous state
-- DROP POLICY IF EXISTS "driver_insert_luxor_media" ON storage.objects;
-- DROP POLICY IF EXISTS "driver_update_luxor_media" ON storage.objects;
-- DROP POLICY IF EXISTS "driver_delete_luxor_media" ON storage.objects;
-- DROP POLICY IF EXISTS "public read luxor-media" ON storage.objects;
--
-- -- 2. Drop cancel_notified_at column
-- ALTER TABLE IF EXISTS public.bookings
--   DROP COLUMN IF EXISTS cancel_notified_at;
--
-- -- 3. Drop create_booking function
-- DROP FUNCTION IF EXISTS public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text);
--
-- NOTIFY pgrst, 'reload schema';
--
-- COMMIT;
-- ============================================================================
