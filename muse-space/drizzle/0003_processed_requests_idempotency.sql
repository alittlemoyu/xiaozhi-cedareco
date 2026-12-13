CREATE TABLE processed_requests (
  request_id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  args_text TEXT NOT NULL,
  response_text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
