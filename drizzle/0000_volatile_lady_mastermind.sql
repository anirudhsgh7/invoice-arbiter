CREATE TYPE "public"."decision_status" AS ENUM('auto_approved', 'needs_review', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('invoice', 'credit_note', 'statement', 'other');--> statement-breakpoint
CREATE TYPE "public"."extraction_method" AS ENUM('text', 'vision');--> statement-breakpoint
CREATE TYPE "public"."pipeline_stage" AS ENUM('intake', 'read', 'extract', 'validate', 'match', 'decide', 'record');--> statement-breakpoint
CREATE TYPE "public"."purchase_order_status" AS ENUM('open', 'closed', 'canceled');--> statement-breakpoint
CREATE TYPE "public"."run_event_level" AS ENUM('info', 'success', 'warning', 'error');--> statement-breakpoint
CREATE TYPE "public"."run_event_type" AS ENUM('run_created', 'stage_started', 'stage_completed', 'stage_failed', 'log', 'result', 'error');--> statement-breakpoint
CREATE TYPE "public"."run_source" AS ENUM('upload', 'sample');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('queued', 'processing', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."vendor_status" AS ENUM('approved', 'pending', 'blocked');--> statement-breakpoint
CREATE TABLE "vendors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"normalized_name" text NOT NULL,
	"aliases" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" "vendor_status" DEFAULT 'pending' NOT NULL,
	"tax_id" text,
	"country" varchar(2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vendors_name_not_empty" CHECK (length(trim("vendors"."name")) > 0),
	CONSTRAINT "vendors_normalized_name_not_empty" CHECK (length(trim("vendors"."normalized_name")) > 0),
	CONSTRAINT "vendors_country_format" CHECK ("vendors"."country" is null or "vendors"."country" ~ '^[A-Z]{2}$')
);
--> statement-breakpoint
CREATE TABLE "po_line_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"po_id" uuid NOT NULL,
	"line_number" integer NOT NULL,
	"description" text NOT NULL,
	"quantity" numeric(12, 3) NOT NULL,
	"unit_price_cents" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "po_line_items_line_number_positive" CHECK ("po_line_items"."line_number" > 0),
	CONSTRAINT "po_line_items_description_not_empty" CHECK (length(trim("po_line_items"."description")) > 0),
	CONSTRAINT "po_line_items_quantity_positive" CHECK ("po_line_items"."quantity" > 0),
	CONSTRAINT "po_line_items_unit_price_nonnegative" CHECK ("po_line_items"."unit_price_cents" >= 0),
	CONSTRAINT "po_line_items_amount_nonnegative" CHECK ("po_line_items"."amount_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "purchase_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"po_number" text NOT NULL,
	"normalized_po_number" text NOT NULL,
	"vendor_id" uuid NOT NULL,
	"description" text,
	"total_cents" bigint NOT NULL,
	"currency" varchar(3) DEFAULT 'USD' NOT NULL,
	"issued_at" date NOT NULL,
	"status" "purchase_order_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "purchase_orders_po_number_not_empty" CHECK (length(trim("purchase_orders"."po_number")) > 0),
	CONSTRAINT "purchase_orders_normalized_po_number_not_empty" CHECK (length(trim("purchase_orders"."normalized_po_number")) > 0),
	CONSTRAINT "purchase_orders_total_cents_nonnegative" CHECK ("purchase_orders"."total_cents" >= 0),
	CONSTRAINT "purchase_orders_currency_format" CHECK ("purchase_orders"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
CREATE TABLE "run_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"type" "run_event_type" NOT NULL,
	"stage" "pipeline_stage",
	"level" "run_event_level" DEFAULT 'info' NOT NULL,
	"message" text NOT NULL,
	"duration_ms" integer,
	"data_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "run_events_seq_positive" CHECK ("run_events"."seq" > 0),
	CONSTRAINT "run_events_message_not_empty" CHECK (length(trim("run_events"."message")) > 0),
	CONSTRAINT "run_events_duration_ms_nonnegative" CHECK ("run_events"."duration_ms" is null or "run_events"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "run_status" DEFAULT 'queued' NOT NULL,
	"source" "run_source" DEFAULT 'upload' NOT NULL,
	"decision" "decision_status",
	"confidence" numeric(4, 3),
	"duplicate_of_run_id" uuid,
	"vendor_id" uuid,
	"po_id" uuid,
	"file_name" text NOT NULL,
	"file_mime_type" text NOT NULL,
	"file_size_bytes" integer NOT NULL,
	"file_hash" text NOT NULL,
	"file_data" text NOT NULL,
	"raw_text" text,
	"extraction_method" "extraction_method",
	"document_type" "document_type",
	"invoice_number" text,
	"normalized_invoice_number" text,
	"invoice_date" date,
	"due_date" date,
	"vendor_name_raw" text,
	"po_number_raw" text,
	"currency" varchar(3),
	"subtotal_cents" bigint,
	"tax_cents" bigint,
	"shipping_cents" bigint,
	"total_cents" bigint,
	"extraction_json" jsonb,
	"validation_json" jsonb,
	"match_json" jsonb,
	"reasons_json" jsonb,
	"next_action" text,
	"model" text,
	"prompt_version" text,
	"rules_version" integer,
	"duration_ms" integer,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "runs_confidence_range" CHECK ("runs"."confidence" is null or ("runs"."confidence" >= 0 and "runs"."confidence" <= 1)),
	CONSTRAINT "runs_file_size_range" CHECK ("runs"."file_size_bytes" > 0 and "runs"."file_size_bytes" <= 4194304),
	CONSTRAINT "runs_currency_format" CHECK ("runs"."currency" is null or "runs"."currency" ~ '^[A-Z]{3}$'),
	CONSTRAINT "runs_subtotal_cents_nonnegative" CHECK ("runs"."subtotal_cents" is null or "runs"."subtotal_cents" >= 0),
	CONSTRAINT "runs_tax_cents_nonnegative" CHECK ("runs"."tax_cents" is null or "runs"."tax_cents" >= 0),
	CONSTRAINT "runs_shipping_cents_nonnegative" CHECK ("runs"."shipping_cents" is null or "runs"."shipping_cents" >= 0),
	CONSTRAINT "runs_total_cents_nonnegative" CHECK ("runs"."total_cents" is null or "runs"."total_cents" >= 0),
	CONSTRAINT "runs_rules_version_positive" CHECK ("runs"."rules_version" is null or "runs"."rules_version" >= 1),
	CONSTRAINT "runs_duration_ms_nonnegative" CHECK ("runs"."duration_ms" is null or "runs"."duration_ms" >= 0)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value_json" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"description" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_key_not_empty" CHECK (length(trim("settings"."key")) > 0),
	CONSTRAINT "settings_version_positive" CHECK ("settings"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "po_line_items" ADD CONSTRAINT "po_line_items_po_id_purchase_orders_id_fk" FOREIGN KEY ("po_id") REFERENCES "public"."purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "run_events" ADD CONSTRAINT "run_events_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_duplicate_of_run_id_runs_id_fk" FOREIGN KEY ("duplicate_of_run_id") REFERENCES "public"."runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_po_id_purchase_orders_id_fk" FOREIGN KEY ("po_id") REFERENCES "public"."purchase_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "vendors_normalized_name_uidx" ON "vendors" USING btree ("normalized_name");--> statement-breakpoint
CREATE INDEX "vendors_status_idx" ON "vendors" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "po_line_items_po_id_line_number_uidx" ON "po_line_items" USING btree ("po_id","line_number");--> statement-breakpoint
CREATE INDEX "po_line_items_po_id_idx" ON "po_line_items" USING btree ("po_id");--> statement-breakpoint
CREATE UNIQUE INDEX "purchase_orders_normalized_po_number_uidx" ON "purchase_orders" USING btree ("normalized_po_number");--> statement-breakpoint
CREATE INDEX "purchase_orders_vendor_id_idx" ON "purchase_orders" USING btree ("vendor_id");--> statement-breakpoint
CREATE INDEX "purchase_orders_status_idx" ON "purchase_orders" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "run_events_run_id_seq_uidx" ON "run_events" USING btree ("run_id","seq");--> statement-breakpoint
CREATE INDEX "run_events_run_id_idx" ON "run_events" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "run_events_created_at_idx" ON "run_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "runs_file_hash_idx" ON "runs" USING btree ("file_hash");--> statement-breakpoint
CREATE INDEX "runs_vendor_invoice_idx" ON "runs" USING btree ("vendor_id","normalized_invoice_number");--> statement-breakpoint
CREATE INDEX "runs_po_id_idx" ON "runs" USING btree ("po_id");--> statement-breakpoint
CREATE INDEX "runs_status_idx" ON "runs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "runs_decision_idx" ON "runs" USING btree ("decision");--> statement-breakpoint
CREATE INDEX "runs_created_at_idx" ON "runs" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "runs_duplicate_of_idx" ON "runs" USING btree ("duplicate_of_run_id");