-- Migration 024: Fix Global Review DoS Trigger & Strengthen Review Rate Limiting
-- Purpose:
--   1. Raise global circuit-breaker from 10 to 60 reviews/hour so a single spammer cannot lock out the entire site.
--   2. Restrict per-author submissions: block duplicate guest_name / author_name exceeding 2 per hour.
--   3. Block duplicate review text (via exact match and md5 text hash) within 1 hour to prevent copy-paste spamming.

BEGIN;

CREATE OR REPLACE FUNCTION public.limit_review_spam()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_total_hour int;
  v_name_hour int;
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

REVOKE ALL ON FUNCTION public.limit_review_spam() FROM public;
GRANT EXECUTE ON FUNCTION public.limit_review_spam() TO anon, authenticated;

DROP TRIGGER IF EXISTS limit_review_spam ON public.reviews;
CREATE TRIGGER limit_review_spam
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.limit_review_spam();

COMMIT;
