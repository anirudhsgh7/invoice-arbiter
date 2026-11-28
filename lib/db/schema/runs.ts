import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import type { JsonObject, JsonValue } from "../json";
import {
  decisionStatusEnum,
  documentTypeEnum,
  extractionMethodEnum,
  pipelineStageEnum,
  runEventLevelEnum,
  runEventTypeEnum,
  runSourceEnum,
  runStatusEnum,
} from "./enums";
import { purchaseOrders } from "./purchase-orders";
import { vendors } from "./vendors";

export const runs = pgTable(
  "runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    status: runStatusEnum("status").notNull().default("queued"),
    source: runSourceEnum("source").notNull().default("upload"),
    decision: decisionStatusEnum("decision"),
    confidence: numeric("confidence", { precision: 4, scale: 3 }),
    duplicateOfRunId: uuid("duplicate_of_run_id").references(
      (): AnyPgColumn => runs.id,
      { onDelete: "set null" },
    ),
    vendorId: uuid("vendor_id").references(() => vendors.id, {
      onDelete: "set null",
    }),
    poId: uuid("po_id").references(() => purchaseOrders.id, {
      onDelete: "set null",
    }),
    fileName: text("file_name").notNull(),
    fileMimeType: text("file_mime_type").notNull(),
    fileSizeBytes: integer("file_size_bytes").notNull(),
    fileHash: text("file_hash").notNull(),
    fileData: text("file_data").notNull(),
    rawText: text("raw_text"),
    extractionMethod: extractionMethodEnum("extraction_method"),
    documentType: documentTypeEnum("document_type"),
    invoiceNumber: text("invoice_number"),
    normalizedInvoiceNumber: text("normalized_invoice_number"),
    invoiceDate: date("invoice_date", { mode: "string" }),
    dueDate: date("due_date", { mode: "string" }),
    vendorNameRaw: text("vendor_name_raw"),
    poNumberRaw: text("po_number_raw"),
    currency: varchar("currency", { length: 3 }),
    subtotalCents: bigint("subtotal_cents", { mode: "number" }),
    taxCents: bigint("tax_cents", { mode: "number" }),
    shippingCents: bigint("shipping_cents", { mode: "number" }),
    totalCents: bigint("total_cents", { mode: "number" }),
    extractionJson: jsonb("extraction_json").$type<JsonObject>(),
    validationJson: jsonb("validation_json").$type<JsonObject>(),
    matchJson: jsonb("match_json").$type<JsonObject>(),
    reasonsJson: jsonb("reasons_json").$type<JsonValue>(),
    nextAction: text("next_action"),
    model: text("model"),
    promptVersion: text("prompt_version"),
    rulesVersion: integer("rules_version"),
    rulesJson: jsonb("rules_json").$type<JsonObject>(),
    durationMs: integer("duration_ms"),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("runs_file_hash_idx").on(table.fileHash),
    index("runs_vendor_invoice_idx").on(
      table.vendorId,
      table.normalizedInvoiceNumber,
    ),
    index("runs_po_id_idx").on(table.poId),
    index("runs_status_idx").on(table.status),
    index("runs_decision_idx").on(table.decision),
    index("runs_created_at_idx").on(table.createdAt.desc()),
    index("runs_duplicate_of_idx").on(table.duplicateOfRunId),
    check(
      "runs_confidence_range",
      sql`${table.confidence} is null or (${table.confidence} >= 0 and ${table.confidence} <= 1)`,
    ),
    check(
      "runs_file_size_range",
      sql`${table.fileSizeBytes} > 0 and ${table.fileSizeBytes} <= 4194304`,
    ),
    check(
      "runs_currency_format",
      sql`${table.currency} is null or ${table.currency} ~ '^[A-Z]{3}$'`,
    ),
    check(
      "runs_subtotal_cents_nonnegative",
      sql`${table.subtotalCents} is null or ${table.subtotalCents} >= 0`,
    ),
    check(
      "runs_tax_cents_nonnegative",
      sql`${table.taxCents} is null or ${table.taxCents} >= 0`,
    ),
    check(
      "runs_shipping_cents_nonnegative",
      sql`${table.shippingCents} is null or ${table.shippingCents} >= 0`,
    ),
    check(
      "runs_total_cents_nonnegative",
      sql`${table.totalCents} is null or ${table.totalCents} >= 0`,
    ),
    check(
      "runs_rules_version_positive",
      sql`${table.rulesVersion} is null or ${table.rulesVersion} >= 1`,
    ),
    check(
      "runs_duration_ms_nonnegative",
      sql`${table.durationMs} is null or ${table.durationMs} >= 0`,
    ),
  ],
);

export const runEvents = pgTable(
  "run_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    type: runEventTypeEnum("type").notNull(),
    stage: pipelineStageEnum("stage"),
    level: runEventLevelEnum("level").notNull().default("info"),
    message: text("message").notNull(),
    durationMs: integer("duration_ms"),
    dataJson: jsonb("data_json").$type<JsonObject>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("run_events_run_id_seq_uidx").on(table.runId, table.seq),
    index("run_events_run_id_idx").on(table.runId),
    index("run_events_created_at_idx").on(table.createdAt),
    check("run_events_seq_positive", sql`${table.seq} > 0`),
    check(
      "run_events_message_not_empty",
      sql`length(trim(${table.message})) > 0`,
    ),
    check(
      "run_events_duration_ms_nonnegative",
      sql`${table.durationMs} is null or ${table.durationMs} >= 0`,
    ),
  ],
);

export type Run = typeof runs.$inferSelect;
export type NewRun = typeof runs.$inferInsert;
export type RunEvent = typeof runEvents.$inferSelect;
export type NewRunEvent = typeof runEvents.$inferInsert;
