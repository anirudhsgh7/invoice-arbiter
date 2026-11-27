import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { purchaseOrderStatusEnum } from "./enums";
import { vendors } from "./vendors";

export const purchaseOrders = pgTable(
  "purchase_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    poNumber: text("po_number").notNull(),
    normalizedPoNumber: text("normalized_po_number").notNull(),
    vendorId: uuid("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "restrict" }),
    description: text("description"),
    totalCents: bigint("total_cents", { mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    issuedAt: date("issued_at", { mode: "string" }).notNull(),
    status: purchaseOrderStatusEnum("status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("purchase_orders_normalized_po_number_uidx").on(
      table.normalizedPoNumber,
    ),
    index("purchase_orders_vendor_id_idx").on(table.vendorId),
    index("purchase_orders_status_idx").on(table.status),
    check(
      "purchase_orders_po_number_not_empty",
      sql`length(trim(${table.poNumber})) > 0`,
    ),
    check(
      "purchase_orders_normalized_po_number_not_empty",
      sql`length(trim(${table.normalizedPoNumber})) > 0`,
    ),
    check(
      "purchase_orders_total_cents_nonnegative",
      sql`${table.totalCents} >= 0`,
    ),
    check(
      "purchase_orders_currency_format",
      sql`${table.currency} ~ '^[A-Z]{3}$'`,
    ),
  ],
);

export const poLineItems = pgTable(
  "po_line_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    poId: uuid("po_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),
    lineNumber: integer("line_number").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
    unitPriceCents: bigint("unit_price_cents", { mode: "number" }).notNull(),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("po_line_items_po_id_line_number_uidx").on(
      table.poId,
      table.lineNumber,
    ),
    index("po_line_items_po_id_idx").on(table.poId),
    check(
      "po_line_items_line_number_positive",
      sql`${table.lineNumber} > 0`,
    ),
    check(
      "po_line_items_description_not_empty",
      sql`length(trim(${table.description})) > 0`,
    ),
    check("po_line_items_quantity_positive", sql`${table.quantity} > 0`),
    check(
      "po_line_items_unit_price_nonnegative",
      sql`${table.unitPriceCents} >= 0`,
    ),
    check(
      "po_line_items_amount_nonnegative",
      sql`${table.amountCents} >= 0`,
    ),
  ],
);

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type NewPurchaseOrder = typeof purchaseOrders.$inferInsert;
export type PoLineItem = typeof poLineItems.$inferSelect;
export type NewPoLineItem = typeof poLineItems.$inferInsert;
