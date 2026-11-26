-- ============================================================================
-- SUBMARINA TRIPS - COMPLETE STANDALONE DATABASE SCHEMA (FULL_SCHEMA.sql)
-- Synthesized across Migrations 001 through 026.
--
-- This script is completely idempotent (safe to run on a brand-new database or
-- an existing database). It sets up all extensions, types, tables, constraints,
-- indexes, RPC functions, triggers, RLS policies, storage bucket configurations,
-- permissions, and initial seed data.
--
-- Target: Supabase SQL Editor (PostgreSQL 15+)
-- ============================================================================

BEGIN;

-- ─── SECTION 1: EXTENSIONS & CUSTOM TYPES ────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
    CREATE TYPE public.booking_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
  END IF;
END $$;


-- ─── SECTION 2: TABLES & SCHEMAS ─────────────────────────────────────────────

-- 1. DRIVER ADMINS (maps Supabase auth.users to driver role)
CREATE TABLE IF NOT EXISTS public.driver_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

-- 2. DESTINATIONS (Catalog of routes, tours, and transfer packages)
CREATE TABLE IF NOT EXISTS public.destinations (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                       text UNIQUE NOT NULL,
  name                       text NOT NULL,
  description                text,
  image_url                  text,
  est_price_egp              int CHECK (est_price_egp IS NULL OR est_price_egp >= 0),
  is_active                  boolean NOT NULL DEFAULT true,
  sort_order                 int NOT NULL DEFAULT 0,
  display_order              int DEFAULT 0,
  pickup_default             text DEFAULT 'Luxor',
  dropoff_default            text,
  duration                   text DEFAULT 'Flexible',
  distance                   text,
  highlights                 text[] DEFAULT '{}',
  badge                      text,
  category                   text DEFAULT 'intercity',
  tag                        text,
  price_usd                  numeric(10,2) DEFAULT 0.00,
  luxury_price_usd           numeric(10,2),
  hiace_price_usd            numeric(10,2),
  roundtrip_price_usd        numeric(10,2),
  luxury_roundtrip_price_usd numeric(10,2),
  hiace_roundtrip_price_usd  numeric(10,2),
  per_person_price_usd       numeric(10,2),
  original_price_usd         numeric(10,2) CONSTRAINT destinations_original_price_usd_check CHECK (original_price_usd IS NULL OR original_price_usd > 0) DEFAULT NULL,
  discount_percent           int CHECK (discount_percent IS NULL OR (discount_percent >= 1 AND discount_percent <= 90)) DEFAULT NULL,
  discount_badge             text DEFAULT NULL,
  allow_roundtrip            boolean DEFAULT false,
  translations               jsonb DEFAULT '{}'::jsonb
);

-- 3. DRIVER PROFILE (Company & dispatcher profile information)
CREATE TABLE IF NOT EXISTS public.driver_profile (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL DEFAULT 'Submarina Trips Dispatch Team',
  title            text NOT NULL DEFAULT 'Executive Chauffeur & Tourism Fleet',
  photo_url        text NOT NULL DEFAULT 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
  bio              text NOT NULL DEFAULT 'Ahlan wa sahlan! Welcome to Submarina Trips (submarinatrips.com). We provide private luxury transfers, airport Meet & Greet, and bespoke excursions across Luxor, Aswan, Hurghada, and Cairo.',
  phone            text NOT NULL DEFAULT '201000000000',
  email            text DEFAULT 'info@submarinatrips.com',
  experience_years int NOT NULL DEFAULT 12,
  car_model        text NOT NULL DEFAULT 'Modern Toyota Hiace / Sedan (Air Conditioned)',
  rating           numeric(2,1) NOT NULL DEFAULT 5.0,
  reviews_count    int NOT NULL DEFAULT 220,
  is_available     boolean NOT NULL DEFAULT true,
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 4. BOOKINGS (Trip reservations and dispatch status)
CREATE TABLE IF NOT EXISTS public.bookings (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  public_token             uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  destination_id           uuid REFERENCES public.destinations(id) ON DELETE SET NULL,
  pickup_location          text NOT NULL,
  dropoff_location         text NOT NULL,
  pickup_at                timestamptz NOT NULL,
  passengers               int NOT NULL,
  bags                     int NOT NULL DEFAULT 0,
  guest_name               text NOT NULL,
  guest_phone              text NOT NULL,
  guest_email              text,
  notes                    text,
  est_price_egp            int,
  final_price_egp          int CHECK (final_price_egp IS NULL OR final_price_egp >= 0),
  status                   public.booking_status NOT NULL DEFAULT 'pending',
  driver_note              text CHECK (driver_note IS NULL OR char_length(driver_note) <= 500),
  decided_at               timestamptz,
  notified_at              timestamptz,
  customer_notified_status text,
  customer_notified_at     timestamptz,
  cancel_notified_at       timestamptz,
  user_id                  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  vehicle_type             text DEFAULT 'sedan',
  trip_type                text DEFAULT 'one-way',
  price_usd                numeric(10,2) DEFAULT 0.00,
  meet_and_greet           boolean NOT NULL DEFAULT true,
  category                 text DEFAULT 'intercity',
  driver_email             text DEFAULT 'info@submarinatrips.com',
  created_at               timestamptz NOT NULL DEFAULT now()
);

-- Apply validated boundary constraints on bookings
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_name,
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_phone,
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_email,
  DROP CONSTRAINT IF EXISTS chk_bookings_pickup_location,
  DROP CONSTRAINT IF EXISTS chk_bookings_dropoff_location,
  DROP CONSTRAINT IF EXISTS chk_bookings_notes,
  DROP CONSTRAINT IF EXISTS chk_bookings_passengers,
  DROP CONSTRAINT IF EXISTS chk_bookings_bags;

ALTER TABLE public.bookings
  ADD CONSTRAINT chk_bookings_guest_name
    CHECK (char_length(trim(guest_name)) >= 2 AND char_length(trim(guest_name)) <= 100),
  ADD CONSTRAINT chk_bookings_guest_phone
    CHECK (char_length(trim(guest_phone)) >= 6 AND char_length(trim(guest_phone)) <= 30),
  ADD CONSTRAINT chk_bookings_guest_email
    CHECK (guest_email IS NULL OR char_length(trim(guest_email)) <= 254),
  ADD CONSTRAINT chk_bookings_pickup_location
    CHECK (char_length(trim(pickup_location)) >= 1 AND char_length(trim(pickup_location)) <= 200),
  ADD CONSTRAINT chk_bookings_dropoff_location
    CHECK (char_length(trim(dropoff_location)) >= 1 AND char_length(trim(dropoff_location)) <= 200),
  ADD CONSTRAINT chk_bookings_notes
    CHECK (notes IS NULL OR char_length(notes) <= 1000),
  ADD CONSTRAINT chk_bookings_passengers
    CHECK (passengers >= 1 AND passengers <= 15),
  ADD CONSTRAINT chk_bookings_bags
    CHECK (bags >= 0 AND bags <= 15);

-- Enforce the physical passenger capacity of the selected vehicle.
CREATE OR REPLACE FUNCTION public.enforce_booking_vehicle_capacity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_vehicle text;
BEGIN
  v_vehicle := lower(coalesce(nullif(trim(NEW.vehicle_type), ''), 'sedan'));

  IF v_vehicle IN ('sedan', 'luxury') AND NEW.passengers > 3 THEN
    RAISE EXCEPTION 'Vehicle capacity exceeded: sedan and luxury vehicles allow a maximum of 3 passengers';
  END IF;

  IF v_vehicle = 'hiace' AND NEW.passengers > 15 THEN
    RAISE EXCEPTION 'Vehicle capacity exceeded: HiAce allows a maximum of 15 passengers';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_enforce_vehicle_capacity ON public.bookings;
CREATE TRIGGER bookings_enforce_vehicle_capacity
  BEFORE INSERT OR UPDATE OF passengers, vehicle_type ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_booking_vehicle_capacity();

-- 5. REVIEWS (Tourist feedback, ratings, and moderation)
CREATE TABLE IF NOT EXISTS public.reviews (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guest_name    text NOT NULL CHECK (char_length(guest_name) BETWEEN 2 AND 100),
  guest_country text NOT NULL DEFAULT 'Traveler',
  guest_flag    text NOT NULL DEFAULT '🌍',
  trip_route    text NOT NULL DEFAULT 'Luxor Private Tour',
  rating        int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text   text NOT NULL CHECK (char_length(review_text) BETWEEN 5 AND 1000),
  is_verified   boolean NOT NULL DEFAULT false,
  is_approved   boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- 6. SITE VISITS (Lightweight operations telemetry)
CREATE TABLE IF NOT EXISTS public.site_visits (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code text NOT NULL DEFAULT 'XX',
  page_path    text NOT NULL,
  device_type  text DEFAULT 'desktop',
  user_agent   text,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- 7. CLIENT ERROR LOGS (Telemetry for frontend errors)
CREATE TABLE IF NOT EXISTS public.client_error_logs (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message    text NOT NULL,
  stack      text,
  page_path  text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- ─── SECTION 3: PERFORMANCE & OPERATIONAL INDEXES ────────────────────────────

-- Bookings indexes
CREATE INDEX IF NOT EXISTS idx_bookings_status_pickup_at
  ON public.bookings (status, pickup_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id_notnull
  ON public.bookings (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_bookings_phone_created_at
  ON public.bookings (guest_phone, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_created_at_desc
  ON public.bookings (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_status_created_at
  ON public.bookings (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_bookings_user_status
  ON public.bookings (user_id, status);

CREATE INDEX IF NOT EXISTS idx_bookings_guest_phone
  ON public.bookings (guest_phone);

CREATE INDEX IF NOT EXISTS idx_bookings_guest_email
  ON public.bookings (guest_email);

CREATE INDEX IF NOT EXISTS idx_bookings_public_token
  ON public.bookings (public_token);

-- Destinations indexes
CREATE INDEX IF NOT EXISTS idx_destinations_active_sort
  ON public.destinations (sort_order)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_destinations_active_slug
  ON public.destinations (slug)
  WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_destinations_category_active
  ON public.destinations (category, is_active);

CREATE INDEX IF NOT EXISTS idx_destinations_tourist_gallery
  ON public.destinations (slug DESC)
  WHERE is_active = true AND slug LIKE 'tourist-photo-%';

-- Reviews indexes
CREATE INDEX IF NOT EXISTS idx_reviews_approved_created_at
  ON public.reviews (created_at DESC)
  WHERE is_approved = true;

CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc
  ON public.reviews (created_at DESC, id DESC);

-- Site visits telemetry indexes
CREATE INDEX IF NOT EXISTS idx_site_visits_created_at
  ON public.site_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_country
  ON public.site_visits (country_code, created_at DESC);

-- Client error logs indexes
CREATE INDEX IF NOT EXISTS idx_client_error_logs_created_at
  ON public.client_error_logs (created_at DESC);


-- ─── SECTION 4: FUNCTIONS & STORED PROCEDURES ────────────────────────────────

-- 1. IS_DRIVER: Check if current authenticated caller is an admin driver
CREATE OR REPLACE FUNCTION public.is_driver()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.driver_admins
    WHERE user_id = auth.uid()
  );
$$;

-- 2. GET_BOOKING_BY_TOKEN: Secure booking lookup for tourists via unique UUID token
CREATE OR REPLACE FUNCTION public.get_booking_by_token(p_token uuid)
RETURNS table(
  status           public.booking_status,
  pickup_location  text,
  dropoff_location text,
  pickup_at        timestamptz,
  passengers       integer,
  est_price_egp    integer,
  final_price_egp  integer,
  driver_note      text,
  price_usd        numeric,
  vehicle_type     text,
  trip_type        text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.status, b.pickup_location, b.dropoff_location, b.pickup_at, b.passengers,
         b.est_price_egp, b.final_price_egp, b.driver_note,
         b.price_usd, b.vehicle_type, b.trip_type
  FROM public.bookings b
  WHERE b.public_token = p_token;
$$;

-- 3. CANCEL_BOOKING: Tourist self-cancellation with 3-hour cutoff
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

-- 4. DECIDE_BOOKING: Driver confirmation or rejection
CREATE OR REPLACE FUNCTION public.decide_booking(
  p_id          uuid,
  p_decision    public.booking_status,
  p_final_price int,
  p_note        text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.bookings;
BEGIN
  IF NOT is_driver() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  SELECT * INTO b FROM public.bookings WHERE id = p_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking is not pending';
  END IF;

  UPDATE public.bookings
  SET status = p_decision,
      final_price_egp = coalesce(p_final_price, est_price_egp),
      driver_note = p_note,
      decided_at = now()
  WHERE id = p_id;
END;
$$;

-- 5. DELETE_BOOKING: Driver administrative booking deletion
CREATE OR REPLACE FUNCTION public.delete_booking(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_driver() THEN
    RAISE EXCEPTION 'Unauthorized: Only admin can delete bookings';
  END IF;

  DELETE FROM public.bookings WHERE id = p_id;
END;
$$;

-- 6. GET_MY_TRIPS: Registered tourist bookings history
CREATE OR REPLACE FUNCTION public.get_my_trips()
RETURNS setof public.bookings
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.bookings
  WHERE user_id = auth.uid()
  ORDER BY pickup_at DESC;
$$;

-- 7. CREATE_BOOKING_SECURE: Production RPC invoked strictly by Cloudflare Edge Function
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
  p_vehicle_type text DEFAULT null,
  p_trip_type    text DEFAULT null,
  p_user_id      uuid DEFAULT null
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
  d          public.destinations%rowtype;
BEGIN
  -- Pickup time: allow 15 minutes clock skew in past, up to 12 months in future
  IF p_pickup_at < now() - interval '15 minutes' THEN
    RAISE EXCEPTION 'Pickup time cannot be in the past';
  END IF;

  IF p_pickup_at > now() + interval '12 months' THEN
    RAISE EXCEPTION 'Pickup time cannot be more than 12 months in the future';
  END IF;

  -- Capacity constraints
  IF p_passengers IS NULL OR p_passengers < 1 OR p_passengers > 15 THEN
    RAISE EXCEPTION 'Invalid number of passengers (1-15 allowed)';
  END IF;

  IF p_bags IS NOT NULL AND (p_bags < 0 OR p_bags > 15) THEN
    RAISE EXCEPTION 'Invalid number of bags (0-15 allowed)';
  END IF;

  -- Text boundary constraints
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
    SELECT count(*) FROM public.bookings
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

  -- Server-side pricing strictly calculated from destinations catalog
  IF p_destination IS NOT NULL THEN
    SELECT * INTO d FROM public.destinations WHERE id = p_destination AND is_active;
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
  INSERT INTO public.bookings (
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

-- 8. CREATE_BOOKING (Legacy RPC - execution strictly revoked in favor of create_booking_secure)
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
  p_vehicle_type text DEFAULT null,
  p_trip_type    text DEFAULT null
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token uuid;
BEGIN
  v_token := public.create_booking_secure(
    p_destination, p_pickup, p_dropoff, p_pickup_at,
    p_passengers, p_bags, p_name, p_phone, p_email, p_notes,
    p_vehicle_type, p_trip_type, auth.uid()
  );
  RETURN v_token;
END;
$$;

-- 9. REVIEWS PREPARE & AUTO-PUBLISH TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.reviews_prepare()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_combined     text;
  v_word         text;
  v_upper_count  int;
  v_letter_count int;
  v_auto_approve boolean := true;
  v_long_words   text[] := ARRAY[
    'fuck',
    'shit',
    'asshole',
    'bitch',
    'شرموط',
    'قحبة',
    'منيوك'
  ];
  v_short_arabic text[] := ARRAY[
    'عرص',
    'كس',
    'طيز'
  ];
BEGIN
  -- Force unverified status on public submission
  NEW.is_verified := false;

  -- Trim all text columns
  NEW.guest_name    := trim(coalesce(NEW.guest_name, ''));
  NEW.review_text   := trim(coalesce(NEW.review_text, ''));
  NEW.guest_country := trim(coalesce(NEW.guest_country, ''));
  NEW.trip_route    := trim(coalesce(NEW.trip_route, ''));
  NEW.guest_flag    := trim(coalesce(NEW.guest_flag, ''));

  -- Validation constraints
  IF char_length(NEW.guest_name) < 2 OR char_length(NEW.guest_name) > 60 THEN
    RAISE EXCEPTION 'Guest name must be between 2 and 60 characters';
  END IF;

  IF char_length(NEW.review_text) < 5 OR char_length(NEW.review_text) > 800 THEN
    RAISE EXCEPTION 'Review text must be between 5 and 800 characters';
  END IF;

  IF NEW.rating IS NULL OR NEW.rating < 1 OR NEW.rating > 5 THEN
    RAISE EXCEPTION 'Rating must be an integer between 1 and 5';
  END IF;

  IF char_length(NEW.guest_country) > 60 THEN
    RAISE EXCEPTION 'Guest country must not exceed 60 characters';
  END IF;

  IF char_length(NEW.trip_route) > 120 THEN
    RAISE EXCEPTION 'Trip route must not exceed 120 characters';
  END IF;

  -- Build combined string for content analysis
  v_combined := NEW.guest_name || ' ' || NEW.review_text;

  -- Check 1: Protocol, www patterns, or common TLDs
  IF v_combined ~* 'https?://'
     OR v_combined ~* '\mwww\.'
     OR v_combined ~* '\.(com|net|org|info|biz|io|co|me|ly|xyz|shop|site|online|app|link|top|club|vip|ru|cn|eg|uk|de|fr|it|es)\M' THEN
    v_auto_approve := false;
  END IF;

  -- Check 2: Email addresses
  IF v_auto_approve AND v_combined ~* '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 3: Sequences of 7+ digits (including Arabic-Indic digits ٠-٩ and phone formats)
  IF v_auto_approve AND v_combined ~ '([0-9\u0660-\u0669\u06F0-\u06F9][\s-]*){7,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 4: Character repeated 8+ consecutive times
  IF v_auto_approve AND v_combined ~* '(.)\1{7,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 5: Mostly uppercase when longer than 20 characters
  IF v_auto_approve AND char_length(NEW.review_text) > 20 THEN
    v_upper_count := char_length(regexp_replace(NEW.review_text, '[^A-Z]', '', 'g'));
    v_letter_count := char_length(regexp_replace(NEW.review_text, '[^a-zA-Z]', '', 'g'));
    IF v_letter_count > 10 AND (v_upper_count::numeric / v_letter_count::numeric) > 0.65 THEN
      v_auto_approve := false;
    END IF;
  END IF;

  -- Check 6: Profanity filter
  IF v_auto_approve THEN
    FOREACH v_word IN ARRAY v_long_words LOOP
      IF lower(v_combined) LIKE ('%' || v_word || '%') THEN
        v_auto_approve := false;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  IF v_auto_approve THEN
    FOREACH v_word IN ARRAY v_short_arabic LOOP
      IF lower(v_combined) ~* ('(^|[^a-zA-Z0-9_\u0600-\u06FF])' || v_word || '([^a-zA-Z0-9_\u0600-\u06FF]|$)') THEN
        v_auto_approve := false;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  -- Assign approval status: true if clean, false if flagged for review
  NEW.is_approved := v_auto_approve;

  RETURN NEW;
END;
$$;

-- 10. LIMIT_REVIEW_SPAM: Multi-tier anti-spam trigger for reviews
CREATE OR REPLACE FUNCTION public.limit_review_spam()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_total_hour     int;
  v_name_hour      int;
  v_text_hash_hour int;
BEGIN
  -- 1. Global circuit-breaker: max 60 reviews across all visitors in past 1 hour
  SELECT count(*) INTO v_total_hour
  FROM public.reviews
  WHERE created_at > now() - interval '1 hour';

  IF v_total_hour >= 60 THEN
    RAISE EXCEPTION 'Too many reviews submitted recently. Please try again later.';
  END IF;

  -- 2. Author limit: max 2 reviews per author / guest_name in past 1 hour
  SELECT count(*) INTO v_name_hour
  FROM public.reviews
  WHERE created_at > now() - interval '1 hour'
    AND lower(trim(guest_name)) = lower(trim(NEW.guest_name));

  IF v_name_hour >= 2 THEN
    RAISE EXCEPTION 'Too many reviews submitted with this name recently. Please try again later.';
  END IF;

  -- 3. Duplicate content check: block identical review text or text hash within past 1 hour
  SELECT count(*) INTO v_text_hash_hour
  FROM public.reviews
  WHERE created_at > now() - interval '1 hour'
    AND (
      md5(lower(trim(review_text))) = md5(lower(trim(NEW.review_text)))
      OR lower(trim(review_text)) = lower(trim(NEW.review_text))
    );

  IF v_text_hash_hour >= 1 THEN
    RAISE EXCEPTION 'Duplicate review content detected recently. Please try again later.';
  END IF;

  RETURN NEW;
END;
$$;

-- 11. RATE_LIMIT_SITE_VISITS: Telemetry rate limiter (max 120/min)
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

-- 12. RATE_LIMIT_CLIENT_ERROR_LOGS: Error telemetry rate limiter (max 30/min)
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


-- ─── SECTION 5: TRIGGERS ─────────────────────────────────────────────────────

-- Reviews auto-publish preparation trigger
DROP TRIGGER IF EXISTS reviews_prepare ON public.reviews;
CREATE TRIGGER reviews_prepare
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.reviews_prepare();

-- Reviews anti-spam rate-limit trigger
DROP TRIGGER IF EXISTS limit_review_spam ON public.reviews;
CREATE TRIGGER limit_review_spam
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.limit_review_spam();

-- Site visits telemetry rate-limiting trigger
DROP TRIGGER IF EXISTS trg_rate_limit_site_visits ON public.site_visits;
CREATE TRIGGER trg_rate_limit_site_visits
  BEFORE INSERT ON public.site_visits
  FOR EACH ROW EXECUTE FUNCTION public.rate_limit_site_visits();

-- Client error logs rate-limiting trigger
DROP TRIGGER IF EXISTS trg_rate_limit_client_error_logs ON public.client_error_logs;
CREATE TRIGGER trg_rate_limit_client_error_logs
  BEFORE INSERT ON public.client_error_logs
  FOR EACH ROW EXECUTE FUNCTION public.rate_limit_client_error_logs();


-- ─── SECTION 6: ROW LEVEL SECURITY & POLICIES ────────────────────────────────

-- Enable RLS across all tables
ALTER TABLE public.driver_admins     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_profile    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_visits       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_error_logs ENABLE ROW LEVEL SECURITY;

-- 1. DESTINATIONS POLICIES
DROP POLICY IF EXISTS "anon_read_active_destinations" ON public.destinations;
CREATE POLICY "anon_read_active_destinations" ON public.destinations
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS "authenticated_read_destinations" ON public.destinations;
CREATE POLICY "authenticated_read_destinations" ON public.destinations
  FOR SELECT TO authenticated
  USING (is_active = true OR (SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_manage_destinations" ON public.destinations;
CREATE POLICY "driver_manage_destinations" ON public.destinations
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_update_destinations" ON public.destinations;
CREATE POLICY "driver_update_destinations" ON public.destinations
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_delete_destinations" ON public.destinations;
CREATE POLICY "driver_delete_destinations" ON public.destinations
  FOR DELETE TO authenticated
  USING ((SELECT public.is_driver()));

-- 2. DRIVER_PROFILE POLICIES
DROP POLICY IF EXISTS "public_read_driver_profile" ON public.driver_profile;
CREATE POLICY "public_read_driver_profile" ON public.driver_profile
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "driver_updates_driver_profile" ON public.driver_profile;
CREATE POLICY "driver_updates_driver_profile" ON public.driver_profile
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_inserts_driver_profile" ON public.driver_profile;
CREATE POLICY "driver_inserts_driver_profile" ON public.driver_profile
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_driver()));

-- 3. BOOKINGS POLICIES
DROP POLICY IF EXISTS "tourist_reads_own_bookings" ON public.bookings;
CREATE POLICY "tourist_reads_own_bookings" ON public.bookings
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "driver_full_access_bookings" ON public.bookings;
CREATE POLICY "driver_full_access_bookings" ON public.bookings
  FOR ALL TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

-- 4. REVIEWS POLICIES
DROP POLICY IF EXISTS "anon_read_approved_reviews" ON public.reviews;
CREATE POLICY "anon_read_approved_reviews" ON public.reviews
  FOR SELECT TO anon
  USING (is_approved = true);

DROP POLICY IF EXISTS "authenticated_read_reviews" ON public.reviews;
CREATE POLICY "authenticated_read_reviews" ON public.reviews
  FOR SELECT TO authenticated
  USING (is_approved = true OR (SELECT public.is_driver()));

DROP POLICY IF EXISTS "public submits pending reviews" ON public.reviews;
CREATE POLICY "public submits pending reviews" ON public.reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK (is_verified = false);

DROP POLICY IF EXISTS "driver_update_reviews" ON public.reviews;
CREATE POLICY "driver_update_reviews" ON public.reviews
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_driver()))
  WITH CHECK ((SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_delete_reviews" ON public.reviews;
CREATE POLICY "driver_delete_reviews" ON public.reviews
  FOR DELETE TO authenticated
  USING ((SELECT public.is_driver()));

-- 5. SITE_VISITS POLICIES
DROP POLICY IF EXISTS "anon_insert_site_visits" ON public.site_visits;
CREATE POLICY "anon_insert_site_visits" ON public.site_visits
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(page_path) <= 255 AND
    char_length(country_code) <= 10 AND
    (device_type IS NULL OR char_length(device_type) <= 50) AND
    (user_agent IS NULL OR char_length(user_agent) <= 500)
  );

DROP POLICY IF EXISTS "driver_select_site_visits" ON public.site_visits;
CREATE POLICY "driver_select_site_visits" ON public.site_visits
  FOR SELECT TO authenticated
  USING (is_driver());

-- 6. CLIENT_ERROR_LOGS POLICIES
DROP POLICY IF EXISTS "anyone_insert_client_error_logs" ON public.client_error_logs;
CREATE POLICY "anyone_insert_client_error_logs" ON public.client_error_logs
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    char_length(message) <= 2000 AND
    (stack IS NULL OR char_length(stack) <= 4000) AND
    (page_path IS NULL OR char_length(page_path) <= 255) AND
    (user_agent IS NULL OR char_length(user_agent) <= 500)
  );

DROP POLICY IF EXISTS "driver_manage_client_error_logs" ON public.client_error_logs;
CREATE POLICY "driver_manage_client_error_logs" ON public.client_error_logs
  FOR ALL TO authenticated
  USING (is_driver())
  WITH CHECK (is_driver());


-- ─── SECTION 7: STORAGE BUCKET & POLICIES ────────────────────────────────────

-- Ensure public storage bucket 'luxor-media' exists with size & mime guards
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'luxor-media',
  'luxor-media',
  true,
  10485760, -- 10 MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public             = true,
    file_size_limit    = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

-- Storage bucket access policies
DROP POLICY IF EXISTS "public read luxor-media" ON storage.objects;
CREATE POLICY "public read luxor-media"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'luxor-media');

DROP POLICY IF EXISTS "driver_insert_luxor_media" ON storage.objects;
CREATE POLICY "driver_insert_luxor_media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_update_luxor_media" ON storage.objects;
CREATE POLICY "driver_update_luxor_media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()))
  WITH CHECK (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));

DROP POLICY IF EXISTS "driver_delete_luxor_media" ON storage.objects;
CREATE POLICY "driver_delete_luxor_media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'luxor-media' AND (SELECT public.is_driver()));


-- ─── SECTION 8: ROLE PERMISSIONS & GRANTS ───────────────────────────────────

-- Grant schema access
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Grant table privileges
GRANT SELECT ON public.destinations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.destinations TO authenticated, service_role;

GRANT SELECT ON public.driver_profile TO anon, authenticated;
GRANT INSERT, UPDATE ON public.driver_profile TO authenticated, service_role;

GRANT SELECT ON public.driver_admins TO authenticated, service_role;

GRANT SELECT ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;

GRANT SELECT, INSERT ON public.reviews TO anon, authenticated;
GRANT UPDATE, DELETE ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;

GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT SELECT ON public.site_visits TO authenticated;
GRANT ALL ON public.site_visits TO service_role;

GRANT INSERT ON public.client_error_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.client_error_logs TO authenticated;
GRANT ALL ON public.client_error_logs TO service_role;

-- Grant function execute privileges
GRANT EXECUTE ON FUNCTION public.is_driver() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_booking_by_token(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.decide_booking(uuid, public.booking_status, int, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_booking(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_my_trips() TO authenticated, service_role;

-- Restrict create_booking_secure strictly to service_role (Cloudflare Edge Function)
REVOKE ALL ON FUNCTION public.create_booking_secure(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_secure(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text, uuid) TO service_role;

-- Legacy create_booking revoked from anon, authenticated, and public
REVOKE EXECUTE ON FUNCTION public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) FROM anon, authenticated, PUBLIC;

-- Trigger functions grants
GRANT EXECUTE ON FUNCTION public.reviews_prepare() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.limit_review_spam() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rate_limit_site_visits() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rate_limit_client_error_logs() TO anon, authenticated, service_role;


-- ─── SECTION 9: REALTIME CONFIGURATION ───────────────────────────────────────

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.destinations;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.driver_profile;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;


-- ─── SECTION 10: SEED DATA INITIALIZATION ────────────────────────────────────

-- Default driver profile row
INSERT INTO public.driver_profile (
  name, title, photo_url, bio, phone, email, experience_years, car_model, rating, reviews_count, is_available
)
SELECT
  'Submarina Trips Dispatch Team',
  'Executive Chauffeur & Tourism Fleet',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
  'Welcome to Submarina Trips (submarinatrips.com). We provide private luxury transfers, airport Meet & Greet, and bespoke excursions across Luxor, Aswan, Hurghada, and Cairo.',
  '201000000000',
  'info@submarinatrips.com',
  12,
  'Modern Toyota Hiace / Sedan (Air Conditioned)',
  5.0,
  220,
  true
WHERE NOT EXISTS (SELECT 1 FROM public.driver_profile);

-- Default core routes with server-side pricing
INSERT INTO public.destinations (
  slug, name, description, est_price_egp, price_usd, roundtrip_price_usd,
  luxury_price_usd, luxury_roundtrip_price_usd, hiace_price_usd, hiace_roundtrip_price_usd,
  per_person_price_usd, allow_roundtrip, sort_order, category
)
VALUES
  ('luxor-aswan', 'Luxor to Aswan Transfer', 'Private intercity transfer with optional temple stops (Edfu & Kom Ombo)', 53, 53, 85, 65, 100, 65, 100, null, true, 1, 'intercity'),
  ('luxor-hurghada', 'Luxor to Hurghada Transfer', 'Direct highway private transfer from Luxor to the Red Sea coast', 53, 53, null, 65, null, 65, null, null, false, 2, 'intercity'),
  ('luxor-marsa-alam', 'Luxor to Marsa Alam Transfer', 'Scenic journey from Luxor to Marsa Alam coastal resorts', 100, 100, null, 120, null, null, null, null, false, 3, 'intercity'),
  ('aswan-marsa-alam', 'Aswan to Marsa Alam Transfer', 'Direct desert route between Aswan and Marsa Alam', 135, 135, null, 145, null, null, null, null, false, 4, 'intercity'),
  ('luxor-cairo', 'Luxor to Cairo VIP Transfer', 'Long-distance private executive transfer between Luxor and Cairo', 160, 160, null, 170, null, 177, null, null, false, 5, 'intercity'),
  ('luxor-airport', 'Luxor Airport Meet & Greet', 'Terminal pickup with personalized name board and direct transfer', 10, 10, null, null, null, 15, null, null, false, 6, 'airport'),
  ('aswan-airport', 'Aswan Airport Meet & Greet', 'VIP pickup at Aswan International Airport to city hotel/Nile cruise', 10, 10, null, null, null, 15, null, null, false, 7, 'airport'),
  ('hurghada-airport', 'Hurghada Airport Meet & Greet', 'On-time pickup at Hurghada Airport directly to your resort', 10, 10, null, null, null, 15, null, null, false, 8, 'airport'),
  ('hurghada-luxor-day-trip', 'Hurghada to Luxor Day Tour', 'Full-day excursion exploring Karnak, Valley of the Kings & Hatshepsut', 140, 140, 140, null, null, null, null, null, true, 9, 'day-trip'),
  ('luxor-over-day-tour', 'Luxor East & West Bank Tour', 'Comprehensive tour of Valley of the Kings, Hatshepsut, Karnak & Luxor Temple', 39, 39, 39, null, null, null, null, null, true, 10, 'day-trip'),
  ('aswan-over-day-tour', 'Aswan Highlights Day Tour', 'Visit Philae Temple, High Dam, and the Unfinished Obelisk with private chauffeur', 50, 50, 50, null, null, null, null, null, true, 11, 'day-trip'),
  ('luxor-aswan-temple-route', 'Luxor to Aswan with Temple Sightseeing', 'Full-day transfer stopping at Edfu Temple of Horus & Kom Ombo Temple', 79, 79, 79, null, null, null, null, null, true, 12, 'day-trip'),
  ('luxor-hot-air-balloon', 'Luxor Sunrise Hot Air Balloon Ride', 'Breathtaking sunrise flight over West Bank monuments and the Nile River', 70, 70, null, null, null, null, null, 70, false, 13, 'excursion')
ON CONFLICT (slug) DO UPDATE
SET price_usd                  = EXCLUDED.price_usd,
    roundtrip_price_usd        = EXCLUDED.roundtrip_price_usd,
    luxury_price_usd           = EXCLUDED.luxury_price_usd,
    luxury_roundtrip_price_usd = EXCLUDED.luxury_roundtrip_price_usd,
    hiace_price_usd            = EXCLUDED.hiace_price_usd,
    hiace_roundtrip_price_usd  = EXCLUDED.hiace_roundtrip_price_usd,
    per_person_price_usd       = EXCLUDED.per_person_price_usd;

NOTIFY pgrst, 'reload schema';

COMMIT;
