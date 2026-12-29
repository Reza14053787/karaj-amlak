CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  source_listing_id TEXT,
  title TEXT NOT NULL,
  url TEXT,
  neighborhood TEXT,
  property_type TEXT,
  transaction_type TEXT,
  price INTEGER,
  deposit INTEGER,
  rent INTEGER,
  area REAL,
  rooms INTEGER,
  floor INTEGER,
  year_built INTEGER,
  advertiser_type TEXT,
  phone TEXT,
  first_seen_at TEXT DEFAULT CURRENT_TIMESTAMP,
  published_at TEXT,
  raw_json TEXT,
  UNIQUE(source, source_listing_id)
);

CREATE TABLE IF NOT EXISTS price_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL,
  price INTEGER,
  deposit INTEGER,
  rent INTEGER,
  recorded_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(listing_id) REFERENCES listings(id)
);

CREATE TABLE IF NOT EXISTS source_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,
  started_at TEXT DEFAULT CURRENT_TIMESTAMP,
  finished_at TEXT,
  status TEXT,
  details TEXT
);

CREATE INDEX IF NOT EXISTS idx_listings_source ON listings(source);
CREATE INDEX IF NOT EXISTS idx_listings_neighborhood ON listings(neighborhood);
CREATE INDEX IF NOT EXISTS idx_listings_published ON listings(published_at);
