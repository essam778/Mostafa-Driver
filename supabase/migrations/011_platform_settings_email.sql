-- ============================================================================
-- MIGRATION 011: Platform Settings & Driver Notification Email
-- Run this in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cfssevntrdspvewbvjfj/sql/new
-- ============================================================================

ALTER TABLE IF EXISTS driver_profile 
  ADD COLUMN IF NOT EXISTS email text DEFAULT 'info@submarinatrips.com';

UPDATE driver_profile 
  SET email = 'info@submarinatrips.com' 
  WHERE email IS NULL;
