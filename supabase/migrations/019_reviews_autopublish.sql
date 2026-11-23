-- ============================================================================
-- Migration 019: Reviews Auto-Publish, Review Anti-Spam & Booking Input Constraints
-- ============================================================================
-- 1. Updates reviews INSERT policy to only require is_verified = false (auto-approval
--    handled via BEFORE INSERT trigger reviews_prepare).
-- 2. BEFORE INSERT trigger reviews_prepare():
--    - Enforces is_verified = false
--    - Trims text inputs and validates length constraints
--    - Anti-spam filters: protocol/www/TLD domains (common extensions), email addresses,
--      runs of 7+ digits (including Arabic-Indic digits ٠-٩), 8+ repeated characters,
--      excessive uppercase (>65% when length > 20).
--    - Curated profanity blocklist: long words matched as substring (fuck, shit, asshole,
--      bitch, شرموط, قحبة, منيوك); short Arabic profanities matched as whole words
--      (عرص, كس, طيز) with boundary [^a-zA-Z0-9_\u0600-\u06FF] to allow innocent words (كسب, كسر, كسل).
--      Accusation words ('scam', 'fraud', 'نصاب', 'احتيال') are never held.
-- 3. Replaces limit_review_spam trigger to count all reviews in past 1 hr (max 10 overall,
--    max 3 per guest_name case-insensitively).
-- 4. Adds explicit CHECK constraints on public.bookings (table complies, safe plain ADD).
-- ============================================================================

BEGIN;

-- ─── 1. REVIEWS INSERT POLICY ───────────────────────────────────────────────
-- Allow public submissions requiring only is_verified = false.
-- The trigger below manages is_approved safely on the server.
DROP POLICY IF EXISTS "public submits pending reviews" ON public.reviews;
DROP POLICY IF EXISTS "public_insert_review" ON public.reviews;

CREATE POLICY "public submits pending reviews"
  ON public.reviews
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (is_verified = false);


-- ─── 2. REVIEWS PREPARE & AUTO-PUBLISH TRIGGER FUNCTION ─────────────────────
CREATE OR REPLACE FUNCTION public.reviews_prepare()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_combined text;
  v_word text;
  v_upper_count int;
  v_letter_count int;
  v_auto_approve boolean := true;
  -- Curated English & Arabic profanity blocklist (real profanity only).
  -- Accusations ('scam', 'fraud', 'نصاب', 'احتيال') are not blocked.
  v_long_words text[] := ARRAY[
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
  -- Force unverified status on submission
  NEW.is_verified := false;

  -- Trim all text columns
  NEW.guest_name := trim(coalesce(NEW.guest_name, ''));
  NEW.review_text := trim(coalesce(NEW.review_text, ''));
  NEW.guest_country := trim(coalesce(NEW.guest_country, ''));
  NEW.trip_route := trim(coalesce(NEW.trip_route, ''));
  NEW.guest_flag := trim(coalesce(NEW.guest_flag, ''));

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

  -- Build combined string for content analysis (both name and text are scanned)
  v_combined := NEW.guest_name || ' ' || NEW.review_text;

  -- Check 1: Protocol, www patterns, or dot followed as a whole word by common TLD
  IF v_combined ~* 'https?://'
     OR v_combined ~* '\mwww\.'
     OR v_combined ~* '\.(com|net|org|info|biz|io|co|me|ly|xyz|shop|site|online|app|link|top|club|vip|ru|cn|eg|uk|de|fr|it|es)\M' THEN
    v_auto_approve := false;
  END IF;

  -- Check 2: No email addresses
  IF v_auto_approve AND v_combined ~* '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 3: No sequence of 7+ digits (including Arabic-Indic digits ٠-٩ and spaces/dashes)
  IF v_auto_approve AND v_combined ~ '([0-9\u0660-\u0669\u06F0-\u06F9][\s-]*){7,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 4: No character repeated 8+ consecutive times (e.g. 'aaaaaaa', '!!!!!!!')
  IF v_auto_approve AND v_combined ~* '(.)\1{7,}' THEN
    v_auto_approve := false;
  END IF;

  -- Check 5: Not mostly uppercase when longer than 20 characters
  IF v_auto_approve AND char_length(NEW.review_text) > 20 THEN
    v_upper_count := char_length(regexp_replace(NEW.review_text, '[^A-Z]', '', 'g'));
    v_letter_count := char_length(regexp_replace(NEW.review_text, '[^a-zA-Z]', '', 'g'));
    IF v_letter_count > 10 AND (v_upper_count::numeric / v_letter_count::numeric) > 0.65 THEN
      v_auto_approve := false;
    END IF;
  END IF;

  -- Check 6: Check profanity blocklist
  -- Long words (4+ chars) matched as substring
  IF v_auto_approve THEN
    FOREACH v_word IN ARRAY v_long_words LOOP
      IF lower(v_combined) LIKE ('%' || v_word || '%') THEN
        v_auto_approve := false;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  -- Short Arabic words (<4 chars) matched as whole words with boundary class
  -- (not a-z, 0-9, underscore or Arabic letters U+0600-U+06FF)
  IF v_auto_approve THEN
    FOREACH v_word IN ARRAY v_short_arabic LOOP
      IF lower(v_combined) ~* ('(^|[^a-zA-Z0-9_\u0600-\u06FF])' || v_word || '([^a-zA-Z0-9_\u0600-\u06FF]|$)') THEN
        v_auto_approve := false;
        EXIT;
      END IF;
    END LOOP;
  END IF;

  -- Assign approval status: true if clean, false if pending manual review
  NEW.is_approved := v_auto_approve;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.reviews_prepare() FROM public;
GRANT EXECUTE ON FUNCTION public.reviews_prepare() TO anon, authenticated;

DROP TRIGGER IF EXISTS reviews_prepare ON public.reviews;
CREATE TRIGGER reviews_prepare
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.reviews_prepare();


-- ─── 3. REVIEWS RATE LIMITING TRIGGER FUNCTION ──────────────────────────────
-- Counts ALL reviews submitted in the past 1 hour (approved or pending):
-- Max 10 per hour overall, max 3 per hour with the same guest_name (case-insensitive).
CREATE OR REPLACE FUNCTION public.limit_review_spam()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total_hour int;
  v_name_hour int;
BEGIN
  -- Count total reviews created in the past 1 hour
  SELECT count(*) INTO v_total_hour
  FROM public.reviews
  WHERE created_at > now() - interval '1 hour';

  IF v_total_hour >= 10 THEN
    RAISE EXCEPTION 'Too many reviews submitted recently. Please try again later.';
  END IF;

  -- Count reviews created in the past 1 hour with the same guest_name
  SELECT count(*) INTO v_name_hour
  FROM public.reviews
  WHERE created_at > now() - interval '1 hour'
    AND lower(trim(guest_name)) = lower(trim(NEW.guest_name));

  IF v_name_hour >= 3 THEN
    RAISE EXCEPTION 'Too many reviews submitted with this name recently. Please try again later.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.limit_review_spam() FROM public;
GRANT EXECUTE ON FUNCTION public.limit_review_spam() TO anon, authenticated;

DROP TRIGGER IF EXISTS limit_review_spam ON public.reviews;
CREATE TRIGGER limit_review_spam
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.limit_review_spam();


-- ─── 4. INPUT CONSTRAINTS ON BOOKINGS ───────────────────────────────────────
-- Plain ADD CONSTRAINT is safe as all active bookings comply with these standard boundaries.
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_name,
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_phone,
  DROP CONSTRAINT IF EXISTS chk_bookings_guest_email,
  DROP CONSTRAINT IF EXISTS chk_bookings_pickup_location,
  DROP CONSTRAINT IF EXISTS chk_bookings_dropoff_location,
  DROP CONSTRAINT IF EXISTS chk_bookings_notes;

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
    CHECK (notes IS NULL OR char_length(notes) <= 1000);

NOTIFY pgrst, 'reload schema';

COMMIT;

-- ============================================================================
-- ROLLBACK SCRIPT (commented out)
-- Run the statements below to undo this migration:
--
-- BEGIN;
--
-- -- 1. Revert reviews INSERT policy to require pending status
-- DROP POLICY IF EXISTS "public submits pending reviews" ON public.reviews;
-- CREATE POLICY "public submits pending reviews"
--   ON public.reviews
--   FOR INSERT
--   TO anon, authenticated
--   WITH CHECK (is_verified = false AND is_approved = false);
--
-- -- 2. Drop reviews_prepare trigger and function
-- DROP TRIGGER IF EXISTS reviews_prepare ON public.reviews;
-- DROP FUNCTION IF EXISTS public.reviews_prepare();
--
-- -- 3. Restore previous limit_review_spam function (pending reviews only)
-- CREATE OR REPLACE FUNCTION public.limit_review_spam()
-- RETURNS trigger
-- LANGUAGE plpgsql
-- SECURITY DEFINER
-- SET search_path = public
-- AS $$
-- BEGIN
--   IF (
--     SELECT count(*) FROM public.reviews
--     WHERE is_approved = false AND created_at > now() - interval '1 hour'
--   ) >= 10 THEN
--     RAISE EXCEPTION 'Too many reviews submitted. Please try again later';
--   END IF;
--   RETURN NEW;
-- END;
-- $$;
--
-- -- 4. Drop bookings check constraints
-- ALTER TABLE public.bookings
--   DROP CONSTRAINT IF EXISTS chk_bookings_guest_name,
--   DROP CONSTRAINT IF EXISTS chk_bookings_guest_phone,
--   DROP CONSTRAINT IF EXISTS chk_bookings_guest_email,
--   DROP CONSTRAINT IF EXISTS chk_bookings_pickup_location,
--   DROP CONSTRAINT IF EXISTS chk_bookings_dropoff_location,
--   DROP CONSTRAINT IF EXISTS chk_bookings_notes;
--
-- NOTIFY pgrst, 'reload schema';
--
-- COMMIT;
-- ============================================================================
