-- ============================================================================
-- MIGRATION 015: Performance Indexes, Category Split, and Price Extraction
-- ============================================================================

-- 1. Ensure all vehicle price, multi-language translation and category columns exist on destinations
ALTER TABLE public.destinations
  ADD COLUMN IF NOT EXISTS price_usd numeric(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS luxury_price_usd numeric(10,2),
  ADD COLUMN IF NOT EXISTS hiace_price_usd numeric(10,2),
  ADD COLUMN IF NOT EXISTS roundtrip_price_usd numeric(10,2),
  ADD COLUMN IF NOT EXISTS allow_roundtrip boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS translations jsonb DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'intercity';

-- 2. Index destinations for ultra-fast homepage queries (Fleet vs Tourists vs Active Routes)
CREATE INDEX IF NOT EXISTS idx_destinations_active_slug
  ON public.destinations (is_active, slug);

CREATE INDEX IF NOT EXISTS idx_destinations_category_active
  ON public.destinations (category, is_active);

-- 3. Index bookings for fast admin dispatch queries & filtering
CREATE INDEX IF NOT EXISTS idx_bookings_status_created_at
  ON public.bookings (status, created_at DESC);

-- 4. Enhance create_booking function to automatically extract cash USD price from notes
-- into est_price_egp if p_destination is null (e.g., booked via static route configuration)
CREATE OR REPLACE FUNCTION public.create_booking(
  p_destination uuid,
  p_pickup text,
  p_dropoff text,
  p_pickup_at timestamptz,
  p_passengers int,
  p_bags int,
  p_name text,
  p_phone text,
  p_email text,
  p_notes text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token uuid;
  v_price int;
  v_effective_user uuid;
  v_extracted_price text;
BEGIN
  v_effective_user := auth.uid();

  -- Immediate or future pickup allowed (allow 15 min clock skew)
  IF p_pickup_at < now() - INTERVAL '15 minutes' THEN
    RAISE EXCEPTION 'Pickup time cannot be in the past';
  END IF;

  -- Anti-spam rate limiting: max 10 bookings per phone per hour
  IF (
    SELECT COUNT(*)
    FROM bookings
    WHERE guest_phone = trim(p_phone)
      AND created_at > now() - INTERVAL '1 hour'
  ) >= 10 THEN
    RAISE EXCEPTION 'Too many requests. Please try again later';
  END IF;

  -- 1. Try finding price from destinations table
  IF p_destination IS NOT NULL THEN
    SELECT est_price_egp INTO v_price
    FROM destinations
    WHERE id = p_destination AND is_active;
  END IF;

  -- 2. Fallback: Parse USD cash rate from structured notes [Total: $XX USD]
  IF v_price IS NULL AND p_notes IS NOT NULL THEN
    BEGIN
      v_extracted_price := substring(p_notes FROM 'Total:\s*\$([0-9]+)');
      IF v_extracted_price IS NOT NULL AND v_extracted_price <> '' THEN
        v_price := v_extracted_price::int;
      END IF;
    EXCEPTION WHEN OTHERS THEN
      v_price := NULL;
    END;
  END IF;

  INSERT INTO bookings (
    destination_id,
    pickup_location,
    dropoff_location,
    pickup_at,
    passengers,
    bags,
    guest_name,
    guest_phone,
    guest_email,
    notes,
    est_price_egp,
    user_id
  ) VALUES (
    p_destination,
    trim(p_pickup),
    trim(p_dropoff),
    p_pickup_at,
    p_passengers,
    coalesce(p_bags, 0),
    trim(p_name),
    trim(p_phone),
    nullif(trim(p_email), ''),
    nullif(trim(p_notes), ''),
    v_price,
    v_effective_user
  )
  RETURNING public_token INTO v_token;

  RETURN v_token;
END;
$$;

-- 4. Re-grant execution permissions
REVOKE ALL ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) TO anon, authenticated;
