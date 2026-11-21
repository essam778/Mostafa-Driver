begin;

-- 1) الـ RLS شغالة على كل الجداول (مفيش تأثير لو شغالة أصلاً)
alter table public.bookings       enable row level security;
alter table public.destinations   enable row level security;
alter table public.reviews        enable row level security;
alter table public.driver_profile enable row level security;
alter table public.driver_admins  enable row level security;
alter table public.fx_rates       enable row level security;

-- 2) fx_rates مش مستخدم: ملوش وصول من المتصفح
revoke all on public.fx_rates from anon, authenticated;

-- 3) destinations: الزوار قراءة بس، والكتابة للمسجّلين (والسواق بس بالـ RLS)
revoke all on public.destinations from anon, authenticated;
grant select on public.destinations to anon, authenticated;
grant insert, update, delete on public.destinations to authenticated;

-- 4) reviews: الزوار يقروا ويضيفوا (ريفيو معلّق بالـ RLS)، والسواق يعدّل ويمسح
revoke all on public.reviews from anon, authenticated;
grant select, insert on public.reviews to anon, authenticated;
grant update, delete on public.reviews to authenticated;

-- 5) driver_profile: قراءة كل الأعمدة ما عدا email، والسواق يضيف ويعدّل
revoke all on public.driver_profile from anon, authenticated;
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ')
    into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'driver_profile' and column_name <> 'email';
  execute format('grant select (%s) on public.driver_profile to anon, authenticated', cols);
end $$;
grant insert, update on public.driver_profile to authenticated;

-- 6) صفحة تتبع الحجز ترجّع السعر والعربية ونوع الرحلة
drop function if exists public.get_booking_by_token(uuid);

create function public.get_booking_by_token(p_token uuid)
returns table(
  status           booking_status,
  pickup_location  text,
  dropoff_location text,
  pickup_at        timestamptz,
  passengers       integer,
  est_price_egp    integer,
  final_price_egp  integer,
  driver_note      text,
  price_usd        numeric,
  vehicle_type     text,
  trip_type        text
)
language sql
stable
security definer
set search_path = public
as $$
  select b.status, b.pickup_location, b.dropoff_location, b.pickup_at, b.passengers,
         b.est_price_egp, b.final_price_egp, b.driver_note,
         b.price_usd, b.vehicle_type, b.trip_type
  from bookings b
  where b.public_token = p_token
$$;

revoke all on function public.get_booking_by_token(uuid) from public;
grant execute on function public.get_booking_by_token(uuid) to anon, authenticated;

-- 7) حد للريفيوهات الوهمية: 10 ريفيوهات معلّقة كحد أقصى في الساعة
create or replace function public.limit_review_spam()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (
    select count(*) from public.reviews
    where is_approved = false and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many reviews submitted. Please try again later';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_review_spam() from public;

drop trigger if exists limit_review_spam on public.reviews;
create trigger limit_review_spam
  before insert on public.reviews
  for each row execute function public.limit_review_spam();

notify pgrst, 'reload schema';

commit;