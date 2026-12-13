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
  version: integer("version").notNull().default(0),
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
