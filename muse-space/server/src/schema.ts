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
