-- Migration 028: Enforce vehicle-specific passenger capacity on bookings.
-- Server-side pricing in create_booking_secure remains unchanged.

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
