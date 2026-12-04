ALTER TABLE programs ADD COLUMN curriculum TEXT;
ALTER TABLE programs ADD COLUMN daily_schedule_json TEXT;

ALTER TABLE gallery_items
  ADD COLUMN media_type TEXT NOT NULL DEFAULT 'photo'
  CHECK (media_type IN ('photo', 'video'));
ALTER TABLE gallery_items ADD COLUMN video_url TEXT;

CREATE INDEX idx_gallery_published_type_order
  ON gallery_items(is_published, media_type, sort_order, created_at DESC);
