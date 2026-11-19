-- ============================================================================
-- MIGRATION 008: Submarina Trips Scalable Architecture & USD Pricing
-- Domain: submarinatrips.com
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend bookings table for high scalability, vehicle types & USD pricing
alter table bookings 
  add column if not exists vehicle_type text default 'sedan',
  add column if not exists trip_type text default 'one-way',
  add column if not exists price_usd numeric(10,2) default 0.00,
  add column if not exists meet_and_greet boolean not null default true,
  add column if not exists category text default 'intercity',
  add column if not exists driver_email text default 'info@submarinatrips.com';

-- 2. Performance indexes for high scale and instant querying
create index if not exists idx_bookings_user_status on bookings(user_id, status);
create index if not exists idx_bookings_pickup_status on bookings(status, pickup_at desc);
create index if not exists idx_bookings_guest_phone on bookings(guest_phone);
create index if not exists idx_bookings_guest_email on bookings(guest_email);
create index if not exists idx_bookings_public_token on bookings(public_token);

-- 3. Update driver_profile defaults to Submarina Trips company
update driver_profile
set name = 'Submarina Trips Dispatch Team',
    title = 'Executive Chauffeur & Tourism Fleet',
    bio = 'Welcome to Submarina Trips (submarinatrips.com). We provide private luxury transfers, airport Meet & Greet, and bespoke excursions across Luxor, Aswan, Hurghada, and Cairo.'
where id in (select id from driver_profile limit 1);

-- 4. Extend destinations table for scalable routes
alter table destinations
  add column if not exists price_usd numeric(10,2) default 0.00,
  add column if not exists luxury_price_usd numeric(10,2),
  add column if not exists hiace_price_usd numeric(10,2),
  add column if not exists roundtrip_price_usd numeric(10,2),
  add column if not exists allow_roundtrip boolean default false;
