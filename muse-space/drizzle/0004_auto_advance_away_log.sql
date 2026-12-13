ALTER TABLE pond ADD COLUMN last_auto_advance_date TEXT;
--> statement-breakpoint
UPDATE pond SET last_auto_advance_date = '2026-12-13' WHERE id = 1;
--> statement-breakpoint
CREATE TABLE away_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  real_date TEXT NOT NULL,
  pond_day INTEGER NOT NULL,
  kind TEXT NOT NULL,
  text TEXT NOT NULL,
  seen_at INTEGER,
  created_at INTEGER NOT NULL,
  UNIQUE (real_date, kind)
);
