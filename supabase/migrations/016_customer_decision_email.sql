س-- Migration 016: Track customer decision notification status and timestamp
-- Adds columns to public.bookings to record whether and when a customer was notified
-- of a booking decision (approved/rejected), preventing duplicate notifications and enabling retry.

ALTER TABLE IF EXISTS public.bookings
  ADD COLUMN IF NOT EXISTS customer_notified_status text,
  ADD COLUMN IF NOT EXISTS customer_notified_at timestamptz;
