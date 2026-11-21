-- Migration 017: Server-side pricing calculation and destination vehicle rates
-- Redesigns create_booking so that trip price is calculated strictly on the database
-- from destinations table rates, preventing client-side price tampering.
-- Also adds extended vehicle rates (luxury_roundtrip, hiace_roundtrip, per_person)
-- and populates vehicle_type, trip_type, price_usd, and category directly on bookings.

begin;

-- 1) أعمدة جديدة في جدول الرحلات (translations ناقص أصلاً، وده سبب ضياع أسعار الأدمن)
alter table public.destinations
  add column if not exists luxury_roundtrip_price_usd numeric,
  add column if not exists hiace_roundtrip_price_usd  numeric,
  add column if not exists per_person_price_usd       numeric,
  add column if not exists translations               jsonb;

-- 2) سعر السيدان ذهاب = السعر الموجود حالياً (كان متخزن في est_price_egp)
update public.destinations
set price_usd = est_price_egp
where est_price_egp > 0
  and coalesce(price_usd, 0) = 0
  and slug not like 'tourist-photo-%'
  and slug not like 'fleet-photo-%';

-- 3) الرحلات اللي ضفتها من الأدمن: نفس أسعار luxury/hiace اللي العميل شايفها دلوقتي (سيدان x 1.25)
update public.destinations
set luxury_price_usd = coalesce(luxury_price_usd, round(price_usd * 1.25)),
    hiace_price_usd  = coalesce(hiace_price_usd,  round(price_usd * 1.25))
where price_usd > 0
  and slug not like 'tourist-photo-%'
  and slug not like 'fleet-photo-%';

-- 4) الرحلات الـ 13 اللي في الكود: الأسعار بالظبط زي trips.ts (NULL = العربية/الخيار مش متاح)
update public.destinations d
set price_usd                  = v.sedan::numeric,
    roundtrip_price_usd        = v.sedan_rt::numeric,
    luxury_price_usd           = v.lux::numeric,
    luxury_roundtrip_price_usd = v.lux_rt::numeric,
    hiace_price_usd            = v.hiace::numeric,
    hiace_roundtrip_price_usd  = v.hiace_rt::numeric,
    per_person_price_usd       = v.per_person::numeric
from (values
  ('luxor-aswan',              53,  85,   65,   100,  65,   100,  null),
  ('luxor-hurghada',           53,  null, 65,   null, 65,   null, null),
  ('luxor-marsa-alam',         100, null, 120,  null, null, null, null),
  ('aswan-marsa-alam',         135, null, 145,  null, null, null, null),
  ('luxor-cairo',              160, null, 170,  null, 177,  null, null),
  ('aswan-airport',            10,  null, null, null, 15,   null, null),
  ('luxor-airport',            10,  null, null, null, 15,   null, null),
  ('hurghada-airport',         10,  null, null, null, 15,   null, null),
  ('hurghada-luxor-day-trip',  140, 140,  null, null, null, null, null),
  ('luxor-over-day-tour',      39,  39,   null, null, null, null, null),
  ('aswan-over-day-tour',      50,  50,   null, null, null, null, null),
  ('luxor-aswan-temple-route', 79,  79,   null, null, null, null, null),
  ('luxor-hot-air-balloon',    70,  null, null, null, null, null, 70)
) as v(slug, sedan, sedan_rt, lux, lux_rt, hiace, hiace_rt, per_person)
where d.slug = v.slug;

-- 5) create_booking الجديدة: السيرفر هو اللي يحسب السعر
drop function if exists public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text);

create or replace function public.create_booking(
  p_destination  uuid,
  p_pickup       text,
  p_dropoff      text,
  p_pickup_at    timestamptz,
  p_passengers   int,
  p_bags         int,
  p_name         text,
  p_phone        text,
  p_email        text,
  p_notes        text,
  p_vehicle_type text default null,
  p_trip_type    text default null
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_token    uuid;
  v_vehicle  text;
  v_trip     text;
  v_price    numeric;
  v_category text;
  d          destinations%rowtype;
begin
  if p_pickup_at < now() - interval '15 minutes' then
    raise exception 'Pickup time cannot be in the past';
  end if;

  if p_passengers is null or p_passengers < 1 then
    raise exception 'Invalid number of passengers';
  end if;

  if (
    select count(*) from bookings
    where guest_phone = trim(p_phone)
      and created_at > now() - interval '1 hour'
  ) >= 10 then
    raise exception 'Too many requests. Please try again later';
  end if;

  -- العربية ونوع الرحلة: القيم الصريحة أولاً، وإلا نقراها من بداية الـ notes القديمة
  v_vehicle := lower(nullif(trim(p_vehicle_type), ''));
  if v_vehicle is null then
    v_vehicle := lower(substring(coalesce(p_notes, '') from 'Vehicle:\s*([A-Za-z]+)'));
  end if;
  v_vehicle := coalesce(v_vehicle, 'sedan');

  v_trip := lower(nullif(trim(p_trip_type), ''));
  if v_trip is null then
    v_trip := lower(substring(coalesce(p_notes, '') from 'Trip:\s*([A-Za-z-]+)'));
  end if;
  v_trip := coalesce(v_trip, 'one-way');

  if v_vehicle not in ('sedan', 'luxury', 'hiace') then
    raise exception 'Invalid vehicle type';
  end if;
  if v_trip not in ('one-way', 'round-trip') then
    raise exception 'Invalid trip type';
  end if;

  -- السعر من جدول الرحلات. لو مفيش رحلة (الموقع ما قدرش يحمّلها) السعر يفضل فاضي ويحدده السواق
  if p_destination is not null then
    select * into d from destinations where id = p_destination and is_active;
    if not found then
      raise exception 'This route is not available';
    end if;

    if coalesce(d.per_person_price_usd, 0) > 0 then
      v_price := d.per_person_price_usd * p_passengers;
    else
      v_price := case
        when v_vehicle = 'sedan'  and v_trip = 'round-trip' then d.roundtrip_price_usd
        when v_vehicle = 'sedan'                            then d.price_usd
        when v_vehicle = 'luxury' and v_trip = 'round-trip' then d.luxury_roundtrip_price_usd
        when v_vehicle = 'luxury'                           then d.luxury_price_usd
        when v_vehicle = 'hiace'  and v_trip = 'round-trip' then d.hiace_roundtrip_price_usd
        else d.hiace_price_usd
      end;
      if coalesce(v_price, 0) <= 0 then
        raise exception 'This vehicle or trip type is not available on this route';
      end if;
    end if;
    v_category := d.category;
  end if;

  insert into bookings (
    destination_id, pickup_location, dropoff_location, pickup_at,
    passengers, bags, guest_name, guest_phone, guest_email, notes,
    vehicle_type, trip_type, price_usd, est_price_egp, category, user_id
  ) values (
    p_destination, trim(p_pickup), trim(p_dropoff), p_pickup_at,
    p_passengers, coalesce(p_bags, 0), trim(p_name), trim(p_phone),
    nullif(trim(p_email), ''), nullif(trim(p_notes), ''),
    v_vehicle, v_trip, v_price,
    case when v_price is null then null else round(v_price)::int end,
    coalesce(v_category, 'intercity'), auth.uid()
  )
  returning public_token into v_token;

  return v_token;
end;
$$;

revoke all on function public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) from public;
grant execute on function public.create_booking(uuid, text, text, timestamptz, int, int, text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
