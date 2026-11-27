import { sql } from "drizzle-orm";
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { vendorStatusEnum } from "./enums";

export const vendors = pgTable(
  "vendors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    normalizedName: text("normalized_name").notNull(),
    aliases: text("aliases")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    status: vendorStatusEnum("status").notNull().default("pending"),
    taxId: text("tax_id"),
    country: varchar("country", { length: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("vendors_normalized_name_uidx").on(table.normalizedName),
    index("vendors_status_idx").on(table.status),
    check(
      "vendors_name_not_empty",
      sql`length(trim(${table.name})) > 0`,
    ),
    check(
      "vendors_normalized_name_not_empty",
      sql`length(trim(${table.normalizedName})) > 0`,
    ),
    check(
      "vendors_country_format",
      sql`${table.country} is null or ${table.country} ~ '^[A-Z]{2}$'`,
    ),
  ],
);

export type Vendor = typeof vendors.$inferSelect;
export type NewVendor = typeof vendors.$inferInsert;
