-- ============================================================================
-- MIGRATION 002: User Accounts, Driver Profile & Dynamic Trip Fleet Management
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Add user_id reference to bookings for registered tourists
alter table bookings 
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_bookings_user_id on bookings(user_id);

-- 2. Extend destinations table for richer trip metadata
alter table destinations 
  add column if not exists pickup_default text default 'Luxor',
  add column if not exists dropoff_default text,
  add column if not exists duration text default 'Flexible',
  add column if not exists distance text,
  add column if not exists highlights text[] default '{}',
  add column if not exists badge text;

-- Ensure authenticated driver can perform all operations on destinations
grant insert, update, delete on destinations to authenticated;

-- 3. Create Driver Profile table (allows Mostafa to edit photo, bio, phone, vehicle info)
create table if not exists driver_profile (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Captain Mostafa',
  title text not null default 'Private Tourism Driver & Guide',
  photo_url text not null default 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80',
  bio text not null default 'Ahlan wa sahlan! Welcome to my hometown. Visiting Egypt should feel magical, relaxing, and completely safe. When you book a ride with me, you get a clean modern car, honest upfront pricing in cash, and absolute respect for your pace.',
  phone text not null default '201000000000',
  experience_years int not null default 12,
  car_model text not null default 'Modern Toyota Hiace / Sedan (Air Conditioned)',
  rating numeric(2,1) not null default 5.0,
  reviews_count int not null default 220,
  is_available boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Enable RLS for driver_profile
alter table driver_profile enable row level security;

-- Everyone can read the driver profile
create policy "anyone reads driver profile" on driver_profile 
  for select using (true);

-- Only Mostafa (driver admin) can update his profile
create policy "driver updates own profile" on driver_profile 
  for all using (is_driver()) with check (is_driver());

-- Insert default profile row if empty
insert into driver_profile (name, title, phone, experience_years)
select 'Captain Mostafa', 'Private Tourism Driver & Host', '201000000000', 12
where not exists (select 1 from driver_profile);

-- 4. Update create_booking to accept optional tourist user_id
create or replace function create_booking(
  p_destination uuid, p_pickup text, p_dropoff text, p_pickup_at timestamptz,
  p_passengers int, p_bags int, p_name text, p_phone text, p_email text, p_notes text,
  p_user_id uuid default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare 
  v_token uuid; 
  v_price int;
  v_effective_user uuid;
begin
  -- Use passed user_id or currently authenticated user
  v_effective_user := coalesce(p_user_id, auth.uid());

  if p_pickup_at < now() + interval '3 hours' then
    raise exception 'Pickup must be at least 3 hours from now';
  end if;

  if (select count(*) from bookings where guest_phone = trim(p_phone)
        and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many requests. Please try again later';
  end if;

  select est_price_egp into v_price from destinations where id = p_destination and is_active;

  insert into bookings (
    destination_id, pickup_location, dropoff_location, pickup_at, passengers,
    bags, guest_name, guest_phone, guest_email, notes, est_price_egp, user_id
  )
  values (
    p_destination, trim(p_pickup), trim(p_dropoff), p_pickup_at, p_passengers, coalesce(p_bags, 0),
    trim(p_name), trim(p_phone), nullif(trim(p_email), ''), nullif(trim(p_notes), ''), v_price, v_effective_user
  )
  returning public_token into v_token;

  return v_token;
end $$;

-- 5. Function for tourists to get their personal bookings history
create or replace function get_my_trips()
returns setof bookings
language sql stable security definer set search_path = public as $$
  select * from bookings 
  where user_id = auth.uid()
  order by pickup_at desc;
$$;

-- Allow authenticated users to call get_my_trips
grant execute on function get_my_trips to authenticated;

-- Allow authenticated tourists to read their own bookings via RLS
create policy "tourists read own bookings" on bookings 
  for select to authenticated 
  using (user_id = auth.uid());

-- 6. Enable Realtime on destinations and driver_profile
alter publication supabase_realtime add table destinations;
alter publication supabase_realtime add table driver_profile;

