# Luxor Rides

React + Vite + TS + Tailwind + Supabase. Tourists request a trip, Mostafa approves or rejects it. Cash payment.

## Setup
1. Create a Supabase project. In the SQL editor run `supabase/migrations/001_init.sql`, then `supabase/seed.sql`.
2. Authentication > Users: create Mostafa's user (email + strong password). Turn OFF "Allow new users to sign up".
3. Make him the driver: `insert into driver_admins values ('<his user uuid>');`
4. `cp .env.example .env`, paste the URL and anon key. `npm install && npm run dev`.
5. Add your photos: `public/images/hero.jpg`.
6. Apply `supabase/migrations/002_fx_rates.sql` in the SQL editor.
7. Store the ExchangeRate-API key as a Supabase secret and deploy the rates function:
   ```bash
   supabase secrets set EXCHANGE_RATE_API_KEY=...
   supabase functions deploy rates
   ```
   Optionally set `SITE_ORIGIN` to your site URL to restrict CORS (defaults to `*`).
   Never put `EXCHANGE_RATE_API_KEY` in `.env` or any `VITE_` variable; Vite exposes those to the browser.
8. Apply `supabase/migrations/005_booking_notifications.sql`, then configure WhatsApp Cloud API and deploy the booking notification function:
   ```bash
   supabase secrets set \
     WHATSAPP_ACCESS_TOKEN=... \
     WHATSAPP_PHONE_NUMBER_ID=... \
     SITE_URL=https://your-site.com
   supabase functions deploy booking-notify
   ```
   `WHATSAPP_DRIVER_NUMBER` is optional; it defaults to `driver_profile.phone`. For reliable business-initiated messages, create an approved WhatsApp template and set `WHATSAPP_TEMPLATE_NAME` (and optionally `WHATSAPP_TEMPLATE_LANGUAGE`). Its body variables must be, in order: guest name, phone, email, pickup, dropoff, pickup time, travelers, bags, notes, status URL. Without a template the function sends a plain text message. Never put WhatsApp tokens in `.env` or any `VITE_` variable.

## Production checklist
- Run migrations in order: `001_init.sql`, `002_user_and_fleet_management.sql`, `003_storage_reviews_and_features.sql`, `004_performance_indexes.sql`, `005_booking_notifications.sql`, `006_security_hardening.sql`, then `007_review_moderation.sql`.
- Set the required secrets in Supabase Edge Functions: `SITE_ORIGIN` (exact production origin, not `*`), `SITE_URL` (public site URL for status links), `EXCHANGE_RATE_API_KEY`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and optionally `WHATSAPP_DRIVER_NUMBER`, `WHATSAPP_TEMPLATE_NAME`, and `WHATSAPP_TEMPLATE_LANGUAGE`.
- Disable public sign-ups in Supabase Auth so only the driver/admin account can create privileged sessions.
- Confirm the driver account is added to `driver_admins` and that `is_driver()` works before enabling the admin console.
- Deploy edge functions after setting secrets: `supabase functions deploy rates` and `supabase functions deploy booking-notify`.
- Never put any API tokens, service-role secrets, or WhatsApp credentials in `.env` or any `VITE_` variable.

## Security model
- RLS is on for every table. Tourists cannot read or write `bookings` directly.
- Tourists create bookings and read their own trip only through functions, using an unguessable `public_token` link.
- Only the user listed in `driver_admins` can read all bookings and call `decide_booking`.
- Input limits are enforced in the database, not only in the form. Rate limit: 3 requests per phone per hour. Honeypot field blocks simple bots.
- Never put the `service_role` key in the frontend.

## Next steps
Cloudflare Turnstile on the form, Arabic language, and automated email backups.
