-- Migration 027: Destination Promotional Display Badges and Anchor Strikethrough Pricing
-- Adds optional display-only discount_percent and discount_badge to public.destinations.
-- Note: Checkout calculations and server-side pricing in create_booking_secure remain unchanged.

ALTER TABLE public.destinations
  ADD COLUMN IF NOT EXISTS original_price_usd numeric(10,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS discount_percent integer DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS discount_badge text DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'destinations_original_price_usd_check'
      AND conrelid = 'public.destinations'::regclass
  ) THEN
    ALTER TABLE public.destinations
      ADD CONSTRAINT destinations_original_price_usd_check
      CHECK (original_price_usd IS NULL OR original_price_usd > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'destinations_discount_percent_check'
      AND conrelid = 'public.destinations'::regclass
  ) THEN
    ALTER TABLE public.destinations
      ADD CONSTRAINT destinations_discount_percent_check
      CHECK (discount_percent IS NULL OR (discount_percent >= 1 AND discount_percent <= 90));
  END IF;
END $$;
