CREATE TABLE IF NOT EXISTS featured_shorts (
  pexels_id BIGINT PRIMARY KEY,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO featured_shorts (pexels_id, sort_order)
VALUES (2499611, 0)
ON CONFLICT (pexels_id) DO NOTHING;
