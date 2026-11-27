import { pgEnum } from "drizzle-orm/pg-core";

export const vendorStatusEnum = pgEnum("vendor_status", [
  "approved",
  "pending",
  "blocked",
]);

export const purchaseOrderStatusEnum = pgEnum("purchase_order_status", [
  "open",
  "closed",
  "canceled",
]);

export const runStatusEnum = pgEnum("run_status", [
  "queued",
  "processing",
  "completed",
  "failed",
]);

export const decisionStatusEnum = pgEnum("decision_status", [
  "auto_approved",
  "needs_review",
  "rejected",
]);

export const runSourceEnum = pgEnum("run_source", ["upload", "sample"]);

export const documentTypeEnum = pgEnum("document_type", [
  "invoice",
  "credit_note",
  "statement",
  "other",
]);

export const extractionMethodEnum = pgEnum("extraction_method", [
  "text",
  "vision",
]);

export const pipelineStageEnum = pgEnum("pipeline_stage", [
  "intake",
  "read",
  "extract",
  "validate",
  "match",
  "decide",
  "record",
]);

export const runEventTypeEnum = pgEnum("run_event_type", [
  "run_created",
  "stage_started",
  "stage_completed",
  "stage_failed",
  "log",
  "result",
  "error",
]);

export const runEventLevelEnum = pgEnum("run_event_level", [
  "info",
  "success",
  "warning",
  "error",
]);
