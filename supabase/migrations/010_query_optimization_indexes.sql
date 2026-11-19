-- ============================================================================
-- MIGRATION 010: Query Optimization Indexes
-- Safe, non-destructive indexing for high-scale queries.
-- All statements use CREATE INDEX IF NOT EXISTS.
-- Run in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cfssevntrdspvewbvjfj/sql/new
-- ============================================================================

-- 1. Bookings Dispatch & History Queries
-- Accelerates Admin Dispatch Console order by newest bookings:
CREATE INDEX IF NOT EXISTS idx_bookings_created_at_desc
  ON bookings (created_at DESC, id DESC);

-- Composite index for status-filtered dispatch views:
CREATE INDEX IF NOT EXISTS idx_bookings_status_created_at
  ON bookings (status, created_at DESC);

-- 2. Reviews Management & Public Display
-- Optimizes Admin Reviews Console (all reviews sorted by newest):
CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc
  ON reviews (created_at DESC, id DESC);

-- 3. Destinations & Fleet Gallery Queries
-- Partial index for active tourist & fleet showcase photos (slug starts with 'tourist-photo-'):
CREATE INDEX IF NOT EXISTS idx_destinations_tourist_gallery
  ON destinations (slug DESC)
  WHERE is_active = true AND slug LIKE 'tourist-photo-%';

-- Composite index for active route lookups by slug:
CREATE INDEX IF NOT EXISTS idx_destinations_active_slug
  ON destinations (slug)
  WHERE is_active = true;

-- ============================================================================
-- Verification Queries (Run EXPLAIN ANALYZE to verify index utilization):
-- EXPLAIN ANALYZE SELECT id, guest_name, pickup_location, dropoff_location, status, created_at FROM bookings ORDER BY created_at DESC LIMIT 25;
-- EXPLAIN ANALYZE SELECT id, name, badge, image_url FROM destinations WHERE is_active = true AND slug LIKE 'tourist-photo-%' ORDER BY slug DESC LIMIT 12;
-- EXPLAIN ANALYZE SELECT id, guest_name, rating, review_text, created_at FROM reviews WHERE is_approved = true ORDER BY created_at DESC LIMIT 20;
-- ============================================================================
