-- ===== TABLES =====
create extension if not exists pgcrypto;
create type booking_status as enum ('pending','approved','rejected','cancelled');

create table driver_admins (user_id uuid primary key references auth.users(id) on delete cascade);

create table destinations (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  image_url text,
  est_price_egp int check (est_price_egp >= 0),   -- estimate only, driver confirms
  is_active boolean not null default true,
  sort_order int not null default 0
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  public_token uuid not null unique default gen_random_uuid(), -- tourist's private link
  destination_id uuid references destinations(id),
  pickup_location text not null check (char_length(pickup_location) between 2 and 200),
  dropoff_location text not null check (char_length(dropoff_location) between 2 and 200),
  pickup_at timestamptz not null,
  passengers int not null check (passengers between 1 and 6),
  bags int not null default 0 check (bags between 0 and 10),
  guest_name text not null check (char_length(guest_name) between 2 and 100),
  guest_phone text not null check (char_length(guest_phone) between 6 and 30),
  guest_email text check (char_length(guest_email) <= 200),
  notes text check (char_length(notes) <= 1000),
  est_price_egp int,
  final_price_egp int check (final_price_egp >= 0),
  status booking_status not null default 'pending',
  driver_note text check (char_length(driver_note) <= 500),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index on bookings (status, pickup_at);

-- ===== SECURITY: RLS =====
alter table driver_admins enable row level security;  -- no policies = nobody reads it directly
alter table destinations  enable row level security;
alter table bookings      enable row level security;

revoke all on bookings, driver_admins from anon, authenticated;
grant select on bookings to authenticated;             -- RLS limits this to the driver

create function is_driver() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from driver_admins where user_id = auth.uid()) $$;

create policy "anyone reads active destinations" on destinations for select using (is_active);
create policy "driver manages destinations" on destinations for all using (is_driver()) with check (is_driver());
create policy "driver reads bookings" on bookings for select using (is_driver());
-- No insert/update/delete policies on bookings: every write goes through the functions below.

-- ===== FUNCTIONS =====
create function create_booking(
  p_destination uuid, p_pickup text, p_dropoff text, p_pickup_at timestamptz,
  p_passengers int, p_bags int, p_name text, p_phone text, p_email text, p_notes text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_token uuid; v_price int;
begin
  if p_pickup_at < now() + interval '3 hours' then
    raise exception 'Pickup must be at least 3 hours from now'; end if;
  if (select count(*) from bookings where guest_phone = trim(p_phone)
        and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Too many requests. Please try again later'; end if;
  select est_price_egp into v_price from destinations where id = p_destination and is_active;
  insert into bookings (destination_id, pickup_location, dropoff_location, pickup_at, passengers,
                        bags, guest_name, guest_phone, guest_email, notes, est_price_egp)
  values (p_destination, trim(p_pickup), trim(p_dropoff), p_pickup_at, p_passengers, coalesce(p_bags,0),
          trim(p_name), trim(p_phone), nullif(trim(p_email),''), nullif(trim(p_notes),''), v_price)
  returning public_token into v_token;
  return v_token;
end $$;

create function get_booking_by_token(p_token uuid)
returns table (status booking_status, pickup_location text, dropoff_location text, pickup_at timestamptz,
               passengers int, est_price_egp int, final_price_egp int, driver_note text)
language sql stable security definer set search_path = public as $$
  select status, pickup_location, dropoff_location, pickup_at, passengers,
         est_price_egp, final_price_egp, driver_note
  from bookings where public_token = p_token $$;

create function cancel_booking(p_token uuid) returns void
language sql security definer set search_path = public as $$
  update bookings set status = 'cancelled'
  where public_token = p_token and status in ('pending','approved') $$;

create function decide_booking(p_id uuid, p_decision booking_status, p_final_price int, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare b bookings;
begin
  if not is_driver() then raise exception 'Not allowed'; end if;
  if p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  select * into b from bookings where id = p_id and status = 'pending' for update;
  if not found then raise exception 'Booking is not pending'; end if;
  if p_decision = 'approved' and exists (
      select 1 from bookings where status = 'approved' and id <> p_id
      and abs(extract(epoch from (pickup_at - b.pickup_at))) < 3*3600) then
    raise exception 'You already have an approved trip within 3 hours of this one'; end if;
  update bookings set status = p_decision, final_price_egp = coalesce(p_final_price, est_price_egp),
         driver_note = p_note, decided_at = now() where id = p_id;
end $$;

revoke execute on all functions in schema public from public;
grant execute on function create_booking, get_booking_by_token, cancel_booking to anon, authenticated;
grant execute on function decide_booking, is_driver to authenticated;
alter publication supabase_realtime add table bookings;  -- live updates for the driver
