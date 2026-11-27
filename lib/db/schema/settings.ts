import { sql } from "drizzle-orm";
import {
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

import type { JsonValue } from "../json";

export const settings = pgTable(
  "settings",
  {
    key: text("key").primaryKey(),
    valueJson: jsonb("value_json").$type<JsonValue>().notNull(),
    version: integer("version").notNull().default(1),
    description: text("description"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "settings_key_not_empty",
      sql`length(trim(${table.key})) > 0`,
    ),
    check("settings_version_positive", sql`${table.version} >= 1`),
  ],
);

export type Setting = typeof settings.$inferSelect;
export type NewSetting = typeof settings.$inferInsert;
