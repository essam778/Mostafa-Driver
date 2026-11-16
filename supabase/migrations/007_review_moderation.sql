-- Public reviews must remain pending and unverified until a driver approves them.
alter table public.reviews
  alter column is_verified set default false,
  alter column is_approved set default false;

drop policy if exists "anyone inserts review" on public.reviews;

create policy "public submits pending reviews"
  on public.reviews
  for insert
  to anon, authenticated
  with check (is_verified = false and is_approved = false);

-- The existing "admin manages reviews" policy remains the approval path for drivers.
