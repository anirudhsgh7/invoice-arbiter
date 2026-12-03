import "./load-env";

import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import type { JsonObject, JsonValue } from "../lib/db/json";
import * as schema from "../lib/db/schema";
import {
  generateHistoricalInvoicePdf,
  formatMoney,
  sha256,
} from "./lib/sample-pdf";
import {
  seedPurchaseOrders,
  seedRuns,
  seedVendors,
  type SeedRun,
} from "./lib/seed-data";

const EXPECTED_BALANCES: Record<
  string,
  { billedCents: number; remainingCents: number }
> = {
  "PO-1042": { billedCents: 0, remainingCents: 50_000_000 },
  "PO-2087": { billedCents: 0, remainingCents: 36_000_000 },
  "PO-3011": { billedCents: 60_000_000, remainingCents: 60_000_000 },
  "PO-4108": { billedCents: 12_400_000, remainingCents: 12_600_000 },
  "PO-5018": { billedCents: 0, remainingCents: 84_000_000 },
  "PO-5021": { billedCents: 0, remainingCents: 84_500_000 },
  "PO-6001": { billedCents: 39_000_000, remainingCents: 3_000_000 },
  "PO-6002": { billedCents: 27_500_000, remainingCents: 500_000 },
  "PO-6003": { billedCents: 72_000_000, remainingCents: 3_000_000 },
  "PO-6004": { billedCents: 14_800_000, remainingCents: 200_000 },
  "PO-6005": { billedCents: 19_500_000, remainingCents: 500_000 },
};

const reasonMessages: Record<string, string> = {
  ALL_CHECKS_PASSED: "All checks passed; invoice is within PO tolerance.",
  VENDOR_PENDING: "Vendor is still pending onboarding.",
  VENDOR_BLOCKED: "Vendor is blocked in the approved vendor list.",
  PO_NOT_FOUND: "No purchase order reference was found.",
  DUPLICATE_INVOICE_NUMBER: "Vendor and invoice number match an earlier run.",
  MISSING_INVOICE_DATE: "Invoice date is missing.",
  ARITHMETIC_MISMATCH: "Invoice total does not reconcile with its lines.",
};

const reasonSeverities: Record<
  string,
  "info" | "warning" | "error"
> = {
  ALL_CHECKS_PASSED: "info",
  VENDOR_PENDING: "warning",
  VENDOR_BLOCKED: "error",
  PO_NOT_FOUND: "warning",
  DUPLICATE_INVOICE_NUMBER: "error",
  MISSING_INVOICE_DATE: "warning",
  ARITHMETIC_MISMATCH: "warning",
};

function getDirectUrl() {
  const url = process.env.DATABASE_URL_UNPOOLED;

  if (!url) {
    throw new Error(
      "Database is not configured. Add DATABASE_URL_UNPOOLED to .env.local.",
    );
  }

  return url;
}

function describeTarget(connectionString: string) {
  const url = new URL(connectionString);
  return `${url.hostname}${url.pathname}`;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function scalar(
  client: Client,
  query: string,
  params?: unknown[],
): Promise<number> {
  const result = await client.query<{ value: string }>(query, params);
  return Number(result.rows[0]?.value ?? 0);
}

function buildJsonForRun(run: SeedRun): {
  extractionJson: JsonObject;
  validationJson: JsonObject;
  matchJson: JsonObject;
  reasonsJson: JsonValue;
  rawText: string;
  poNumber: string | null;
  vendorName: string;
} {
  const vendor = seedVendors.find((item) => item.key === run.vendorKey);
  const po = run.poKey
    ? seedPurchaseOrders.find((item) => item.key === run.poKey)
    : undefined;

  assert(vendor, `Unknown vendor key: ${run.vendorKey}`);

  const poNumber = po?.poNumber ?? null;
  const rawText = [
    `Vendor: ${vendor.name}`,
    `Invoice: ${run.invoiceNumber}`,
    `Date: ${run.invoiceDate ?? "missing"}`,
    `PO: ${poNumber ?? "none"}`,
    `Total: ${formatMoney(run.totalCents)}`,
  ].join("\n");

  const extractionJson: JsonObject = {
    version: 1,
    fields: {
      vendorName: {
        value: vendor.name,
        confidence: 0.99,
        evidence: "Vendor header",
      },
      invoiceNumber: {
        value: run.invoiceNumber,
        confidence: 0.98,
        evidence: "Invoice number field",
      },
      invoiceDate: {
        value: run.invoiceDate,
        confidence: run.invoiceDate ? 0.97 : 0.2,
        evidence: run.invoiceDate ? "Invoice date field" : "Field absent",
      },
      poNumber: {
        value: poNumber,
        confidence: poNumber ? 0.96 : 0.3,
        evidence: poNumber ? "PO reference field" : "No PO reference found",
      },
      currency: {
        value: "INR",
        confidence: 0.99,
        evidence: "Currency field",
      },
    },
    lineItems: [
      {
        description: run.lineItem.description,
        quantity: run.lineItem.quantity,
        unitPriceCents: run.lineItem.unitPriceCents,
        amountCents: run.lineItem.amountCents,
      },
    ],
    totals: {
      subtotalCents: run.subtotalCents,
      taxCents: run.taxCents,
      shippingCents: run.shippingCents,
      totalCents: run.totalCents,
    },
  };

  const requiredFieldsPass = run.invoiceDate !== null;
  const arithmeticPass = run.subtotalCents + run.taxCents === run.totalCents;
  const vendorPass = vendor.status === "approved";
  const duplicatePass = !run.reasonCodes.includes("DUPLICATE_INVOICE_NUMBER");

  const checks: JsonObject[] = [
    {
      code: "required_fields",
      status: requiredFieldsPass ? "pass" : "fail",
      message: requiredFieldsPass
        ? "All required invoice fields were extracted."
        : "Invoice date is missing.",
    },
    {
      code: "arithmetic",
      status: arithmeticPass ? "pass" : "fail",
      message: arithmeticPass
        ? "Line totals reconcile with the invoice total."
        : "Subtotal and total do not reconcile.",
    },
    {
      code: "vendor_status",
      status: vendorPass ? "pass" : "fail",
      message:
        vendor.status === "approved"
          ? "Vendor is approved."
          : `Vendor is ${vendor.status}.`,
    },
    {
      code: "duplicate",
      status: duplicatePass ? "pass" : "fail",
      message: duplicatePass
        ? "No duplicate invoice number found."
        : "Invoice number matches an earlier run.",
    },
    {
      code: "po_reference",
      status: poNumber ? "pass" : "warning",
      message: poNumber
        ? `PO reference ${poNumber} found.`
        : "No PO reference found.",
    },
  ];

  const validationJson: JsonObject = { checks };

  const matchJson: JsonObject = {
    vendor: {
      name: vendor.name,
      status: vendor.status,
      matched: true,
      score: 0.99,
      method: "normalized_name",
    },
    po: poNumber
      ? {
          poNumber,
          matched: true,
          score: 0.96,
          method: "explicit",
        }
      : {
          matched: false,
          candidates: [],
        },
  };

  const reasonsJson: JsonValue = run.reasonCodes.map((code) => ({
    code,
    severity: reasonSeverities[code] ?? "warning",
    message: reasonMessages[code] ?? code,
    evidence: run.description,
  }));

  return {
    extractionJson,
    validationJson,
    matchJson,
    reasonsJson,
    rawText,
    poNumber,
    vendorName: vendor.name,
  };
}

function buildRunEvents(run: SeedRun): Array<{
  type:
    | "run_created"
    | "stage_started"
    | "stage_completed"
    | "result";
  stage: "intake" | "extract" | "match" | "decide" | null;
  level: "info" | "success" | "warning" | "error";
  message: string;
  durationMs: number | null;
}> {
  const decisionLevel: "success" | "warning" | "error" =
    run.decision === "auto_approved"
      ? "success"
      : run.decision === "needs_review"
        ? "warning"
        : "error";

  return [
    {
      type: "run_created" as const,
      stage: null,
      level: "info" as const,
      message: "Run created",
      durationMs: null,
    },
    {
      type: "stage_started" as const,
      stage: "intake" as const,
      level: "info" as const,
      message: "Started intake",
      durationMs: null,
    },
    {
      type: "stage_completed" as const,
      stage: "intake" as const,
      level: "success" as const,
      message: "Intake complete",
      durationMs: 120,
    },
    {
      type: "stage_started" as const,
      stage: "extract" as const,
      level: "info" as const,
      message: "Started extraction",
      durationMs: null,
    },
    {
      type: "stage_completed" as const,
      stage: "extract" as const,
      level: "success" as const,
      message: "Extraction complete",
      durationMs: Math.max(1200, run.durationMs - 1500),
    },
    {
      type: "stage_started" as const,
      stage: "match" as const,
      level: "info" as const,
      message: "Started matching",
      durationMs: null,
    },
    {
      type: "stage_completed" as const,
      stage: "match" as const,
      level: "success" as const,
      message: "Matching complete",
      durationMs: 700,
    },
    {
      type: "stage_completed" as const,
      stage: "decide" as const,
      level: decisionLevel,
      message: "Decision recorded",
      durationMs: 180,
    },
    {
      type: "result" as const,
      stage: null,
      level: decisionLevel,
      message: `Decision: ${run.decision.replaceAll("_", " ")}`,
      durationMs: null,
    },
  ];
}

async function main() {
  const force = process.argv.includes("--force");

  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_PROD_SEED !== "1"
  ) {
    throw new Error(
      "Refusing to seed production. Set ALLOW_PROD_SEED=1 to override.",
    );
  }

  const connectionString = getDirectUrl();
  console.log(`Target: ${describeTarget(connectionString)}`);

  const client = new Client({ connectionString });
  let transactionOpen = false;

  try {
    await client.connect();

    const existing = await client.query<{
      vendors: string;
      purchase_orders: string;
      runs: string;
    }>(
      `select
        (select count(*)::text from vendors) as vendors,
        (select count(*)::text from purchase_orders) as purchase_orders,
        (select count(*)::text from runs) as runs`,
    );

    const existingRow = existing.rows[0];
    const hasExistingData =
      Number(existingRow?.vendors ?? 0) > 0 ||
      Number(existingRow?.purchase_orders ?? 0) > 0 ||
      Number(existingRow?.runs ?? 0) > 0;

    if (hasExistingData && !force) {
      throw new Error(
        "Database already contains domain data. Re-run with --force to replace it.",
      );
    }

    await client.query("begin");
    transactionOpen = true;

    if (hasExistingData) {
      await client.query(
        "truncate table run_events, runs, po_line_items, purchase_orders, vendors cascade",
      );
    }

    const db = drizzle(client, { schema });

    const vendorIds = new Map<string, string>();
    for (const vendor of seedVendors) {
      const [row] = await db
        .insert(schema.vendors)
        .values({
          name: vendor.name,
          normalizedName: vendor.normalizedName,
          aliases: vendor.aliases,
          status: vendor.status,
          taxId: vendor.taxId,
          country: vendor.country,
        })
        .returning({ id: schema.vendors.id });

      assert(row, `Vendor insert failed: ${vendor.name}`);
      vendorIds.set(vendor.key, row.id);
    }

    const poIds = new Map<string, string>();
    for (const po of seedPurchaseOrders) {
      const vendorId = vendorIds.get(po.vendorKey);
      assert(vendorId, `Unknown vendor for ${po.poNumber}`);

      const [row] = await db
        .insert(schema.purchaseOrders)
        .values({
          poNumber: po.poNumber,
          normalizedPoNumber: po.normalizedPoNumber,
          vendorId,
          description: po.description,
          totalCents: po.totalCents,
          issuedAt: po.issuedAt,
          status: po.status,
        })
        .returning({ id: schema.purchaseOrders.id });

      assert(row, `PO insert failed: ${po.poNumber}`);
      poIds.set(po.key, row.id);

      await db.insert(schema.poLineItems).values(
        po.lines.map((line) => ({
          poId: row.id,
          lineNumber: line.lineNumber,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          amountCents: line.amountCents,
        })),
      );
    }

    const runIds = new Map<string, string>();
    let eventCount = 0;

    for (const run of seedRuns) {
      const vendorId = vendorIds.get(run.vendorKey);
      assert(vendorId, `Unknown vendor for run ${run.key}`);

      const poId = run.poKey ? poIds.get(run.poKey) : null;
      if (run.poKey) {
        assert(poId, `Unknown PO for run ${run.key}`);
      }

      const duplicateOfRunId = run.duplicateOfKey
        ? runIds.get(run.duplicateOfKey)
        : null;
      if (run.duplicateOfKey) {
        assert(duplicateOfRunId, `Unknown duplicate parent for ${run.key}`);
      }

      const json = buildJsonForRun(run);
      const pdfBytes = await generateHistoricalInvoicePdf({
        invoiceNumber: run.invoiceNumber,
        vendorName: json.vendorName,
        poNumber: json.poNumber,
        invoiceDate: run.invoiceDate,
        totalCents: run.totalCents,
        variant: run.key,
      });

      const [inserted] = await db
        .insert(schema.runs)
        .values({
          status: "completed",
          source: "upload",
          decision: run.decision,
          confidence: run.confidence,
          duplicateOfRunId,
          vendorId,
          poId: poId ?? null,
          fileName: `${run.key}.pdf`,
          fileMimeType: "application/pdf",
          fileSizeBytes: pdfBytes.byteLength,
          fileHash: sha256(pdfBytes),
          fileData: Buffer.from(pdfBytes).toString("base64"),
          rawText: json.rawText,
          extractionMethod: "text",
          documentType: "invoice",
          invoiceNumber: run.invoiceNumber,
          normalizedInvoiceNumber: run.normalizedInvoiceNumber,
          invoiceDate: run.invoiceDate,
          dueDate: run.dueDate,
          vendorNameRaw: json.vendorName,
          poNumberRaw: json.poNumber,
          currency: "INR",
          subtotalCents: run.subtotalCents,
          taxCents: run.taxCents,
          shippingCents: run.shippingCents,
          totalCents: run.totalCents,
          extractionJson: json.extractionJson,
          validationJson: json.validationJson,
          matchJson: json.matchJson,
          reasonsJson: json.reasonsJson,
          nextAction: run.nextAction,
          model: "seed-fixture",
          promptVersion: "seed-v1",
          rulesVersion: 1,
          durationMs: run.durationMs,
          createdAt: new Date(run.createdAt),
          completedAt: new Date(run.completedAt),
        })
        .returning({ id: schema.runs.id });

      assert(inserted, `Run insert failed: ${run.key}`);
      runIds.set(run.key, inserted.id);

      const eventRows = buildRunEvents(run);
      await db.insert(schema.runEvents).values(
        eventRows.map((event, index) => ({
          runId: inserted.id,
          seq: index + 1,
          type: event.type,
          stage: event.stage,
          level: event.level,
          message: event.message,
          durationMs: event.durationMs,
          dataJson:
            event.type === "result"
              ? ({ nextAction: run.nextAction } as JsonObject)
              : null,
          createdAt: new Date(
            new Date(run.createdAt).getTime() + index * 250,
          ),
        })),
      );
      eventCount += eventRows.length;
    }

    const counts = {
      vendors: await scalar(client, "select count(*)::text as value from vendors"),
      purchaseOrders: await scalar(
        client,
        "select count(*)::text as value from purchase_orders",
      ),
      runs: await scalar(client, "select count(*)::text as value from runs"),
      events: await scalar(
        client,
        "select count(*)::text as value from run_events",
      ),
      autoApproved: await scalar(
        client,
        "select count(*)::text as value from runs where decision = 'auto_approved'",
      ),
      needsReview: await scalar(
        client,
        "select count(*)::text as value from runs where decision = 'needs_review'",
      ),
      rejected: await scalar(
        client,
        "select count(*)::text as value from runs where decision = 'rejected'",
      ),
      distinctHashes: await scalar(
        client,
        "select count(distinct file_hash)::text as value from runs",
      ),
      demoInvoices: await scalar(
        client,
        "select count(*)::text as value from runs where invoice_number in ('SIS-2026-0417', 'SIS-2026-0603', 'MPM-2026-0518', 'MPM-2026-0602', 'CF-2274', 'CF-2281', 'MI-9912', 'SC-7716')",
      ),
      orphanVendors: await scalar(
        client,
        "select count(*)::text as value from runs where vendor_id is null",
      ),
      posWithoutLines: await scalar(
        client,
        "select count(*)::text as value from purchase_orders po where not exists (select 1 from po_line_items li where li.po_id = po.id)",
      ),
    };

    assert(counts.vendors === 10, `Expected 10 vendors, got ${counts.vendors}.`);
    assert(
      counts.purchaseOrders === 11,
      `Expected 11 POs, got ${counts.purchaseOrders}.`,
    );
    assert(counts.runs === 12, `Expected 12 runs, got ${counts.runs}.`);
    assert(
      counts.events === eventCount && counts.events >= 108,
      `Expected ${eventCount} events, got ${counts.events}.`,
    );
    assert(counts.autoApproved === 7, "Expected 7 auto-approved runs.");
    assert(counts.needsReview === 3, "Expected 3 needs-review runs.");
    assert(counts.rejected === 2, "Expected 2 rejected runs.");
    assert(
      counts.distinctHashes === counts.runs,
      "Seeded run file hashes are not unique.",
    );
    assert(
      counts.demoInvoices === 0,
      "A demo-only invoice number appears in seeded history.",
    );
    assert(counts.orphanVendors === 0, "Every seeded run needs a vendor.");
    assert(
      counts.posWithoutLines === 0,
      "Every seeded PO needs at least one line item.",
    );

    const balanceResult = await client.query<{
      po_number: string;
      total_cents: string;
      billed_cents: string;
    }>(
      `select po.po_number,
              po.total_cents::text as total_cents,
              coalesce(sum(r.total_cents) filter (where r.decision = 'auto_approved'), 0)::text as billed_cents
       from purchase_orders po
       left join runs r on r.po_id = po.id
       group by po.id
       order by po.po_number`,
    );

    for (const row of balanceResult.rows) {
      const expected = EXPECTED_BALANCES[row.po_number];
      assert(expected, `Unexpected seeded PO ${row.po_number}.`);
      const billed = Number(row.billed_cents);
      const remaining = Number(row.total_cents) - billed;
      assert(
        billed === expected.billedCents,
        `${row.po_number}: expected billed ${expected.billedCents}, got ${billed}.`,
      );
      assert(
        remaining === expected.remainingCents,
        `${row.po_number}: expected remaining ${expected.remainingCents}, got ${remaining}.`,
      );
    }

    assert(
      (await scalar(
        client,
        "select count(*)::text as value from runs where invoice_number = 'BL-8841' and decision = 'auto_approved'",
      )) === 1,
      "BL-8841 must exist once as the approved duplicate original.",
    );
    assert(
      (await scalar(
        client,
        "select count(*)::text as value from runs where invoice_number = 'SC-7710'",
      )) === 2,
      "SC-7710 must appear as the approved original and seeded duplicate.",
    );
    assert(
      (await scalar(
        client,
        "select count(*)::text as value from runs where invoice_number = 'CF-2201' and decision = 'auto_approved'",
      )) === 1,
      "CF-2201 must exist once as an approved run.",
    );
    assert(
      (await scalar(
        client,
        "select count(*)::text as value from runs where duplicate_of_run_id is not null",
      )) === 1,
      "Exactly one seeded run should link to a duplicate parent.",
    );

    await client.query("commit");
    transactionOpen = false;

    console.log("Seed verification passed.");
    console.log(
      `Vendors: ${counts.vendors} · POs: ${counts.purchaseOrders} · Runs: ${counts.runs} · Events: ${counts.events}`,
    );
    console.log(
      `Decisions: ${counts.autoApproved} approved · ${counts.needsReview} review · ${counts.rejected} rejected`,
    );
    console.log("Demo preconditions: duplicate original and split prior present.");
  } finally {
    if (transactionOpen) {
      try {
        await client.query("rollback");
      } catch {
        // Preserve the original failure.
      }
    }
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seeding failed: ${message}`);
  process.exitCode = 1;
});
