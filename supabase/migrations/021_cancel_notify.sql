-- Migration 021: Add cancel_notified_at to public.bookings
-- Tracks when the driver was notified of a tourist cancellation,
-- preventing duplicate cancellation notifications.

ALTER TABLE IF EXISTS public.bookings
  ADD COLUMN IF NOT EXISTS cancel_notified_at timestamptz;
