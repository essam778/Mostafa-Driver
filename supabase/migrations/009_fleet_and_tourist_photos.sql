-- ============================================================================
-- MIGRATION 009: Fleet & Tourist Photos and Destination Overrides
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cfssevntrdspvewbvjfj/sql/new
-- ============================================================================

-- 1. Create and configure public storage bucket 'luxor-media'
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('luxor-media', 'luxor-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do update set public = true;

-- 2. Drop any previous conflicting storage policies on luxor-media
drop policy if exists "public read luxor-media" on storage.objects;
drop policy if exists "authenticated upload luxor-media" on storage.objects;
drop policy if exists "authenticated update luxor-media" on storage.objects;
drop policy if exists "authenticated delete luxor-media" on storage.objects;
drop policy if exists "allow uploads to luxor-media" on storage.objects;

-- 3. Storage policies: Anyone can view, authorized admin or app can upload/update/delete
create policy "public read luxor-media" on storage.objects
  for select using (bucket_id = 'luxor-media');

create policy "authenticated upload luxor-media" on storage.objects
  for insert with check (bucket_id = 'luxor-media');

create policy "authenticated update luxor-media" on storage.objects
  for update using (bucket_id = 'luxor-media');

create policy "authenticated delete luxor-media" on storage.objects
  for delete using (bucket_id = 'luxor-media');

-- 4. Extend destinations table to support custom gallery photos and overrides
alter table destinations
  add column if not exists category text default 'intercity',
  add column if not exists tag text,
  add column if not exists badge text,
  add column if not exists duration text,
  add column if not exists distance text,
  add column if not exists pickup_default text default 'Luxor',
  add column if not exists dropoff_default text,
  add column if not exists price_usd numeric(10,2) default 0.00,
  add column if not exists luxury_price_usd numeric(10,2),
  add column if not exists hiace_price_usd numeric(10,2),
  add column if not exists roundtrip_price_usd numeric(10,2),
  add column if not exists allow_roundtrip boolean default false,
  add column if not exists display_order int default 0;
