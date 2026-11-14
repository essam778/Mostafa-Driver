-- ============================================================================
-- MIGRATION 006: Security hardening for booking creation and definer functions
-- Run this in your Supabase SQL Editor after migrations 001-005.
-- ============================================================================

-- 1) Remove legacy create_booking signatures that trusted a client-supplied user_id.
drop function if exists public.create_booking(
  uuid, text, text, timestamptz, int, int, text, text, text, text, uuid
);
drop function if exists public.create_booking(
  uuid, text, text, timestamptz, int, int, text, text, text, text
);

-- 2) Recreate create_booking so user_id is always sourced from auth.uid() only.
create or replace function create_booking(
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
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token uuid;
  v_price int;
  v_effective_user uuid;
begin
  v_effective_user := auth.uid();

  if p_pickup_at < now() + interval '3 hours' then
    raise exception 'Pickup must be at least 3 hours from now';
  end if;

  if (
    select count(*)
    from bookings
    where guest_phone = trim(p_phone)
      and created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Too many requests. Please try again later';
  end if;

  select est_price_egp into v_price
  from destinations
  where id = p_destination and is_active;

  insert into bookings (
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
  ) values (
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
  returning public_token into v_token;

  return v_token;
end
$$;

-- 3) Revoke public access and re-grant only the safe function signature.
revoke all on function public.create_booking(
  uuid, text, text, timestamptz, int, int, text, text, text, text
) from public;
revoke execute on function public.create_booking(
  uuid, text, text, timestamptz, int, int, text, text, text, text
) from anon, authenticated;
grant execute on function public.create_booking(
  uuid, text, text, timestamptz, int, int, text, text, text, text
) to anon, authenticated;

-- Security review notes:
-- - create_booking no longer accepts or honors a client-supplied user_id.
-- - booking owner identity is always derived from auth.uid() or left null for anonymous guests.
-- - all existing validation, 3-hour rule, and rate-limit logic remains intact.
-- - decision/status/price values remain server-side controlled by the driver-admin function.
