DROP TABLE entries;
--> statement-breakpoint
DROP TABLE entry_details;
--> statement-breakpoint
CREATE TABLE pond (
  id INTEGER PRIMARY KEY,
  pond_name TEXT NOT NULL DEFAULT '',
  seed INTEGER NOT NULL,
  created_date TEXT NOT NULL,
  save_text TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
