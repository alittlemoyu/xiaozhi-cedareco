import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// The one formal pond. save_text is the engine snapshot serialized with
// JSON.stringify and stored verbatim (key order and number precision kept);
// it is opaque to the UI and never returned by any action.
export const pond = sqliteTable("pond", {
  id: integer("id").primaryKey(),
  pondName: text("pond_name").notNull().default(""),
  seed: integer("seed").notNull(),
  createdDate: text("created_date").notNull(),
  saveText: text("save_text").notNull(),
  // Shanghai date (YYYY-MM-DD) through which the daily auto-advance has
  // run. Reality one day = pond one day; manual observe/wait never
  // touches this. Paused (pending-decision) days stay owed, so this
  // only moves when a day actually auto-advances.
  lastAutoAdvanceDate: text("last_auto_advance_date"),
  version: integer("version").notNull().default(0),
  // Identity of the last committed pond write (see writeCore): every
  // pond-touching batch stamps a fresh nonce under its version guard,
  // and the writer proves its update landed from that conditional
  // update's own RETURNING row carrying this nonce — never by
  // reading the latest value back, which a concurrent writer may
  // already have overwritten. Null until the first write after this
  // column exists.
  writeNonce: text("write_nonce"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Request-level idempotency for write actions: a caller-generated
// request_id is recorded with the action, its arguments and the response
// payload once the write has been applied. A retry carrying the same id
// (double-click, network retry, agent re-send) replays the stored response
// instead of applying the write to the pond a second time. Rows are pruned
// after 30 days.
export const processedRequests = sqliteTable("processed_requests", {
  requestId: text("request_id").primaryKey(),
  action: text("action").notNull(),
  argsText: text("args_text").notNull(),
  responseText: text("response_text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// "你不在的时候" log: one entry per auto-advanced day (real_date is the
// Shanghai date that day belongs to, text is the full scrubbed observe
// output — including any human-help notification it carried), plus a
// "paused" entry on days the pond waited for a decision instead.
// Unique (real_date, kind) makes re-runs and retries insert each entry
// once. Entries stay unread (seen_at null) until Yunzhi marks them
// seen; the page showing them never marks them. Pruned to the most
// recent ~60 entries.
export const awayLog = sqliteTable("away_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  realDate: text("real_date").notNull(),
  pondDay: integer("pond_day").notNull(),
  kind: text("kind", { enum: ["advance", "paused"] }).notNull(),
  text: text("text").notNull(),
  seenAt: integer("seen_at", { mode: "timestamp_ms" }),
  // Nonce of the markAwayLogSeen write that marked this entry, kept
  // for traceability. The marked count itself comes from that
  // update's RETURNING rows, not from reading this column back (a
  // concurrent prune could remove the rows before a count).
  seenNonce: text("seen_nonce"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
