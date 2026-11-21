-- Migration 018: Add price_usd, vehicle_type, trip_type, notes, and guest_name to get_booking_by_token
-- DRAFT ONLY: Do NOT run automatically.

begin;

-- In Postgres, altering the returned columns of a function with returns table(...)
-- requires dropping the existing signature first.
drop function if exists public.get_booking_by_token(uuid);

create or replace function public.get_booking_by_token(p_token uuid)
returns table (
  status          booking_status,
  pickup_location text,
  dropoff_location text,
  pickup_at       timestamptz,
  passengers      int,
  est_price_egp   int,
  final_price_egp int,
  driver_note     text,
  price_usd       numeric,
  vehicle_type    text,
  trip_type       text,
  notes           text,
  guest_name      text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    status,
    pickup_location,
    dropoff_location,
    pickup_at,
    passengers,
    est_price_egp,
    final_price_egp,
    driver_note,
    price_usd,
    vehicle_type,
    trip_type,
    notes,
    guest_name
  from bookings
  where public_token = p_token
$$;

revoke all on function public.get_booking_by_token(uuid) from public;
grant execute on function public.get_booking_by_token(uuid) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
