-- ============================================================================
-- MIGRATION 014: Remove 3-hour constraint on bookings and decisions
-- Allows customers to book rides for anytime (including immediate / urgent pickups)
-- and allows driver admins to confirm trips without 3-hour conflict exceptions.
-- ============================================================================

-- 1. Redefine create_booking without the 3-hour advance requirement
create or replace function public.create_booking(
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

  -- Allow immediate pickups or any future time (allow 15 min past for client/server clock skew)
  if p_pickup_at < now() - interval '15 minutes' then
    raise exception 'Pickup time cannot be in the past';
  end if;

  -- Rate limit: max 10 bookings per phone per hour (anti-spam)
  if (
    select count(*)
    from bookings
    where guest_phone = trim(p_phone)
      and created_at > now() - interval '1 hour'
  ) >= 10 then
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

-- 2. Redefine decide_booking without the 3-hour conflict requirement
create or replace function public.decide_booking(
  p_id uuid,
  p_decision booking_status,
  p_final_price int,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  b bookings;
begin
  if not is_driver() then
    raise exception 'Not allowed';
  end if;

  if p_decision not in ('approved','rejected') then
    raise exception 'Invalid decision';
  end if;

  select * into b from bookings where id = p_id and status = 'pending' for update;
  if not found then
    raise exception 'Booking is not pending';
  end if;

  update bookings
  set status = p_decision,
      final_price_egp = coalesce(p_final_price, est_price_egp),
      driver_note = p_note,
      decided_at = now()
  where id = p_id;
end
$$;

-- 3. Ensure permissions and grants
revoke all on function public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) from public;
grant execute on function public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text) to anon, authenticated;

revoke all on function public.decide_booking(uuid, booking_status, int, text) from public;
grant execute on function public.decide_booking(uuid, booking_status, int, text) to authenticated;
