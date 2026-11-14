-- ============================================================================
-- MIGRATION 004: Performance Indexes
-- Safe to run on any existing database — all use CREATE INDEX IF NOT EXISTS.
-- Run in Supabase SQL Editor (safe, no data loss, no schema changes).
-- ============================================================================

-- ─── bookings ───────────────────────────────────────────────────────────────

-- Already exists from migration 001 (status, pickup_at) — kept for reference:
-- CREATE INDEX IF NOT EXISTS bookings_status_pickup_at_idx ON bookings (status, pickup_at DESC);

-- Conflict-overlap check in decide_booking() scans (status, pickup_at):
CREATE INDEX IF NOT EXISTS idx_bookings_status_pickup_at
  ON bookings (status, pickup_at DESC);

-- get_my_trips() and tourist RLS policy: WHERE user_id = auth.uid()
-- Already exists from migration 002 — reinforced here with partial index
-- (non-null user_id only — saves index space for guest bookings):
CREATE INDEX IF NOT EXISTS idx_bookings_user_id_notnull
  ON bookings (user_id)
  WHERE user_id IS NOT NULL;

-- Rate-limiting sub-query in create_booking():
--   WHERE guest_phone = trim(p_phone) AND created_at > now() - interval '1 hour'
-- A single composite index covers both predicates:
CREATE INDEX IF NOT EXISTS idx_bookings_phone_created_at
  ON bookings (guest_phone, created_at DESC);

-- public_token lookup (get_booking_by_token, cancel_booking):
-- Already a UNIQUE constraint (which implicitly creates a btree index) — no extra index needed.

-- ─── destinations ───────────────────────────────────────────────────────────

-- Homepage query: WHERE is_active = true ORDER BY sort_order
-- Partial index covers only active rows — smaller and faster:
CREATE INDEX IF NOT EXISTS idx_destinations_active_sort
  ON destinations (sort_order)
  WHERE is_active = true;

-- ─── reviews ────────────────────────────────────────────────────────────────

-- loadReviews(): WHERE is_approved = true ORDER BY created_at DESC
-- Partial index on approved reviews only:
CREATE INDEX IF NOT EXISTS idx_reviews_approved_created_at
  ON reviews (created_at DESC)
  WHERE is_approved = true;

-- ─── driver_profile ─────────────────────────────────────────────────────────
-- Only one row ever — no index needed; sequential scan is O(1).

-- ─── EXPLAIN PLAN helpers (read-only, uncomment to validate after applying) ──
-- EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM bookings WHERE status = 'pending' ORDER BY pickup_at DESC;
-- EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM bookings WHERE guest_phone = '+441234567890' AND created_at > now() - interval '1 hour';
-- EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM destinations WHERE is_active = true ORDER BY sort_order;
-- EXPLAIN (ANALYZE, BUFFERS) SELECT id,guest_name,rating,review_text,created_at FROM reviews WHERE is_approved = true ORDER BY created_at DESC LIMIT 30;

