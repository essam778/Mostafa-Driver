-- ============================================================================
-- MIGRATION 003: Supabase Storage, Real Dynamic Reviews & Admin Delete Booking
-- Run this in your Supabase SQL Editor.
-- ============================================================================

-- 1. Create Supabase Storage bucket for trip and driver photos
insert into storage.buckets (id, name, public)
values ('luxor-media', 'luxor-media', true)
on conflict (id) do update set public = true;

-- Storage policies: Anyone can view images, only authenticated users/admin can upload
create policy "public read luxor-media" on storage.objects
  for select using (bucket_id = 'luxor-media');

create policy "authenticated upload luxor-media" on storage.objects
  for insert with check (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

create policy "authenticated update luxor-media" on storage.objects
  for update using (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

create policy "authenticated delete luxor-media" on storage.objects
  for delete using (bucket_id = 'luxor-media' and auth.role() = 'authenticated');

-- 2. Real Customer Reviews Table
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (char_length(guest_name) between 2 and 100),
  guest_country text not null default 'Traveler',
  guest_flag text not null default '🌍',
  trip_route text not null default 'Luxor Private Tour',
  rating int not null check (rating between 1 and 5),
  review_text text not null check (char_length(review_text) between 5 and 1000),
  is_verified boolean not null default true,
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table reviews enable row level security;

-- Everyone can read approved reviews
create policy "anyone reads approved reviews" on reviews
  for select using (is_approved = true);

-- Anyone can submit a review
create policy "anyone inserts review" on reviews
  for insert with check (char_length(review_text) >= 5);

-- Admin can manage (update/delete) reviews
create policy "admin manages reviews" on reviews
  for all using (is_driver()) with check (is_driver());

grant select, insert on reviews to anon, authenticated;
grant all on reviews to authenticated;

-- Enable realtime for reviews
alter publication supabase_realtime add table reviews;

-- 3. Admin Delete Booking RPC Function
create or replace function delete_booking(p_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_driver() then
    raise exception 'Unauthorized: Only admin can delete bookings';
  end if;

  delete from bookings where id = p_id;
end $$;

grant execute on function delete_booking to authenticated;

