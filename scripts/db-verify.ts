import "./load-env";

import { Client } from "pg";

const UNIQUE_INDEXES = [
  "vendors_normalized_name_uidx",
  "purchase_orders_normalized_po_number_uidx",
  "po_line_items_po_id_line_number_uidx",
  "run_events_run_id_seq_uidx",
];

const EXPECTED_FOREIGN_KEYS = [
  {
    table: "purchase_orders",
    column: "vendor_id",
    foreignTable: "vendors",
    foreignColumn: "id",
    deleteRule: "RESTRICT",
  },
  {
    table: "po_line_items",
    column: "po_id",
    foreignTable: "purchase_orders",
    foreignColumn: "id",
    deleteRule: "CASCADE",
  },
  {
    table: "runs",
    column: "vendor_id",
    foreignTable: "vendors",
    foreignColumn: "id",
    deleteRule: "SET NULL",
  },
  {
    table: "runs",
    column: "po_id",
    foreignTable: "purchase_orders",
    foreignColumn: "id",
    deleteRule: "SET NULL",
  },
  {
    table: "runs",
    column: "duplicate_of_run_id",
    foreignTable: "runs",
    foreignColumn: "id",
    deleteRule: "SET NULL",
  },
  {
    table: "run_events",
    column: "run_id",
    foreignTable: "runs",
    foreignColumn: "id",
    deleteRule: "CASCADE",
  },
];

function getDirectUrl() {
  const url = process.env.DATABASE_URL_UNPOOLED;

  if (!url) {
    throw new Error(
      "Database is not configured. Add DATABASE_URL_UNPOOLED to .env.local.",
    );
  }

  return url;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function main() {
  const client = new Client({ connectionString: getDirectUrl() });
  const vendorName = `__verify_vendor_${Date.now()}`;
  let transactionOpen = false;

  try {
    await client.connect();
    await client.query("begin");
    transactionOpen = true;

    const vendorResult = await client.query<{
      id: string;
      status: string;
      aliases: string[];
      created_at: Date;
    }>(
      `insert into vendors (name, normalized_name, aliases, country)
       values ($1, $2, $3, $4)
       returning id, status, aliases, created_at`,
      [vendorName, vendorName, ["Verification Vendor"], "IN"],
    );

    const vendor = vendorResult.rows[0];
    assert(vendor, "Vendor insert returned no row.");
    assert(vendor.status === "pending", "Vendor status default was not pending.");
    assert(
      vendor.aliases.includes("Verification Vendor"),
      "Vendor aliases did not round-trip.",
    );
    assert(vendor.created_at instanceof Date, "Vendor created_at was not a Date.");

    const poResult = await client.query<{ id: string }>(
      `insert into purchase_orders
        (po_number, normalized_po_number, vendor_id, description, total_cents, issued_at, status)
       values ($1, $2, $3, $4, $5, $6, $7)
       returning id`,
      [
        `PO-VERIFY-${Date.now()}`,
        `po-verify-${Date.now()}`,
        vendor.id,
        "Verification PO",
        125_000,
        "2026-11-27",
        "open",
      ],
    );

    const po = poResult.rows[0];
    assert(po, "PO insert returned no row.");

    const lineResult = await client.query<{ id: string }>(
      `insert into po_line_items
        (po_id, line_number, description, quantity, unit_price_cents, amount_cents)
       values ($1, $2, $3, $4, $5, $6)
       returning id`,
      [po.id, 1, "Verification line", "2.500", 50_000, 125_000],
    );

    assert(lineResult.rows[0], "PO line item insert returned no row.");

    const runResult = await client.query<{
      id: string;
      status: string;
      source: string;
    }>(
      `insert into runs
        (file_name, file_mime_type, file_size_bytes, file_hash, file_data,
         vendor_id, po_id, invoice_number, normalized_invoice_number,
         invoice_date, currency, subtotal_cents, tax_cents, total_cents,
         extraction_json)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       returning id, status, source`,
      [
        "verify-invoice.pdf",
        "application/pdf",
        512,
        "a".repeat(64),
        "JVBERi0xLjQK",
        vendor.id,
        po.id,
        "INV-VERIFY-1",
        "inv-verify-1",
        "2026-11-27",
        "INR",
        115_741,
        9_259,
        125_000,
        { version: 1, fields: { vendorName } },
      ],
    );

    const run = runResult.rows[0];
    assert(run, "Run insert returned no row.");
    assert(run.status === "queued", "Run status default was not queued.");
    assert(run.source === "upload", "Run source default was not upload.");

    await client.query(
      `update runs set rules_json = $2, rules_version = 1 where id = $1`,
      [
        run.id,
        {
          version: 1,
          source: "defaults",
          savedAt: null,
          settings: {
            schemaVersion: 1,
            poAmountTolerancePct: 0.02,
            poAmountToleranceMinCents: 10000,
            linePriceTolerancePct: 0.05,
            arithmeticToleranceCents: 5,
            vendorMatchMinScore: 0.82,
            vendorAmbiguityMargin: 0.08,
            poInferenceMinScore: 0.88,
            poInferenceMinMargin: 0.08,
            autoApproveMinConfidence: 0.85,
            duplicateWindowDays: 365,
          },
        },
      ],
    );

    const rulesResult = await client.query<{
      rules_version: number;
      rules_json: { version?: number } | null;
    }>(
      `select rules_version, rules_json from runs where id = $1`,
      [run.id],
    );
    const rulesRow = rulesResult.rows[0];

    assert(rulesRow, "Rules read returned no row.");
    assert(
      rulesRow.rules_version === 1,
      "rules_version was not persisted.",
    );
    assert(
      rulesRow.rules_json?.version === 1,
      "rules_json was not persisted.",
    );

    await client.query(
      `insert into run_events (run_id, seq, type, message)
       values ($1, 1, 'run_created', 'Run created')`,
      [run.id],
    );

    await client.query(
      `insert into run_events (run_id, seq, type, stage, level, message, duration_ms, data_json)
       values ($1, 2, 'stage_completed', 'extract', 'success', 'Extraction completed', 1200, $2)`,
      [run.id, { method: "text", fields: 7 }],
    );

    await client.query(
      `insert into settings (key, value_json, version, description)
       values ($1, $2, $3, $4)`,
      [
        "__verify_setting",
        { amountTolerancePct: 2, minToleranceCents: 10000 },
        1,
        "Verification setting",
      ],
    );

    const joinedResult = await client.query<{
      po_number: string;
      vendor_name: string;
      total_cents: string;
      event_count: string;
    }>(
      `select po.po_number,
              v.name as vendor_name,
              r.total_cents,
              (select count(*)::text from run_events e where e.run_id = r.id) as event_count
       from runs r
       join purchase_orders po on po.id = r.po_id
       join vendors v on v.id = r.vendor_id
       where r.id = $1`,
      [run.id],
    );

    const joined = joinedResult.rows[0];
    assert(joined, "Joined run read returned no row.");
    assert(
      Number(joined.total_cents) === 125_000,
      "Run total did not round-trip.",
    );
    assert(joined.event_count === "2", "Run event count was not 2.");

    const indexResult = await client.query<{ indexname: string }>(
      "select indexname from pg_indexes where schemaname = 'public'",
    );
    const indexNames = new Set(indexResult.rows.map((row) => row.indexname));
    for (const indexName of UNIQUE_INDEXES) {
      assert(indexNames.has(indexName), `Missing unique index: ${indexName}`);
    }

    const fkResult = await client.query<{
      table_name: string;
      column_name: string;
      foreign_table: string;
      foreign_column: string;
      delete_rule: string;
    }>(
      `select tc.table_name,
              kcu.column_name,
              ccu.table_name as foreign_table,
              ccu.column_name as foreign_column,
              rc.delete_rule
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name
        and kcu.constraint_schema = tc.constraint_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name
        and ccu.constraint_schema = tc.constraint_schema
       join information_schema.referential_constraints rc
         on rc.constraint_name = tc.constraint_name
        and rc.constraint_schema = tc.constraint_schema
       where tc.constraint_type = 'FOREIGN KEY'
         and tc.table_schema = 'public'`,
    );

    for (const expected of EXPECTED_FOREIGN_KEYS) {
      const found = fkResult.rows.some(
        (row) =>
          row.table_name === expected.table &&
          row.column_name === expected.column &&
          row.foreign_table === expected.foreignTable &&
          row.foreign_column === expected.foreignColumn &&
          row.delete_rule === expected.deleteRule,
      );
      assert(
        found,
        `Missing FK ${expected.table}.${expected.column} -> ${expected.foreignTable}.${expected.foreignColumn} (${expected.deleteRule})`,
      );
    }

    await client.query("savepoint verify_unique_vendor");
    let duplicateRejected = false;
    try {
      await client.query(
        `insert into vendors (name, normalized_name) values ($1, $2)`,
        [`${vendorName} duplicate`, vendorName],
      );
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : "";
      assert(code === "23505", `Expected unique violation, got ${code || "unknown"}.`);
      duplicateRejected = true;
      await client.query("rollback to savepoint verify_unique_vendor");
    }

    assert(duplicateRejected, "Duplicate vendor insert was not rejected.");

    await client.query("rollback");
    transactionOpen = false;

    const leftoverVendor = await client.query<{ count: string }>(
      "select count(*)::text as count from vendors where normalized_name = $1",
      [vendorName],
    );
    const leftoverSetting = await client.query<{ count: string }>(
      "select count(*)::text as count from settings where key = '__verify_setting'",
    );

    assert(
      leftoverVendor.rows[0]?.count === "0",
      "Verification vendor row was not rolled back.",
    );
    assert(
      leftoverSetting.rows[0]?.count === "0",
      "Verification setting row was not rolled back.",
    );

    console.log("Schema verification passed.");
    console.log(`Unique indexes verified: ${UNIQUE_INDEXES.length}`);
    console.log(`Foreign keys verified: ${EXPECTED_FOREIGN_KEYS.length}`);
    console.log("Transaction test rolled back cleanly.");
  } finally {
    if (transactionOpen) {
      try {
        await client.query("rollback");
      } catch {
        // Ignore rollback errors while preserving the original failure.
      }
    }
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Schema verification failed: ${message}`);
  process.exitCode = 1;
});
