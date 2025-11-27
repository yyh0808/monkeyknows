-- Entry Images Table
-- Stores metadata for images uploaded to R2 for wiki entries
CREATE TABLE IF NOT EXISTS entry_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_slug TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  image_url TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_entry_images_slug ON entry_images(entry_slug);
CREATE INDEX IF NOT EXISTS idx_entry_images_user ON entry_images(user_id);
CREATE INDEX IF NOT EXISTS idx_entry_images_uploaded_at ON entry_images(uploaded_at);
