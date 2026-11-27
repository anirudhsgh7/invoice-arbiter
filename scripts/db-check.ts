import "./load-env";

import { Client } from "pg";

const EXPECTED_TABLES = [
  "po_line_items",
  "purchase_orders",
  "run_events",
  "runs",
  "settings",
  "vendors",
] as const;

const EXPECTED_ENUMS: Record<string, string[]> = {
  vendor_status: ["approved", "pending", "blocked"],
  purchase_order_status: ["open", "closed", "canceled"],
  run_status: ["queued", "processing", "completed", "failed"],
  decision_status: ["auto_approved", "needs_review", "rejected"],
  run_source: ["upload", "sample"],
  document_type: ["invoice", "credit_note", "statement", "other"],
  extraction_method: ["text", "vision"],
  pipeline_stage: [
    "intake",
    "read",
    "extract",
    "validate",
    "match",
    "decide",
    "record",
  ],
  run_event_type: [
    "run_created",
    "stage_started",
    "stage_completed",
    "stage_failed",
    "log",
    "result",
    "error",
  ],
  run_event_level: ["info", "success", "warning", "error"],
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

function normalize(values: string[]) {
  return [...new Set(values)].sort();
}

async function main() {
  const connectionString = getDirectUrl();
  const client = new Client({ connectionString });

  console.log(`Target: ${describeTarget(connectionString)}`);

  try {
    await client.connect();

    const versionResult = await client.query<{ version: string }>(
      "select version()",
    );
    const databaseResult = await client.query<{ current_database: string }>(
      "select current_database()",
    );
    console.log(`Database: ${databaseResult.rows[0]?.current_database}`);
    console.log(`Version: ${versionResult.rows[0]?.version}`);

    const tableResult = await client.query<{ table_name: string }>(
      `select table_name
       from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE'
       order by table_name`,
    );

    const actualTables = tableResult.rows.map((row) => row.table_name);
    const missingTables = EXPECTED_TABLES.filter(
      (table) => !actualTables.includes(table),
    );

    const enumResult = await client.query<{
      enum_name: string;
      enum_value: string;
    }>(
      `select t.typname as enum_name, e.enumlabel as enum_value
       from pg_type t
       join pg_enum e on e.enumtypid = t.oid
       join pg_namespace n on n.oid = t.typnamespace
       where n.nspname = 'public'
       order by t.typname, e.enumsortorder`,
    );

    const actualEnums = new Map<string, string[]>();
    for (const row of enumResult.rows) {
      const values = actualEnums.get(row.enum_name) ?? [];
      values.push(row.enum_value);
      actualEnums.set(row.enum_name, values);
    }

    const enumErrors: string[] = [];
    for (const [enumName, expectedValues] of Object.entries(EXPECTED_ENUMS)) {
      const actualValues = actualEnums.get(enumName);
      if (!actualValues) {
        enumErrors.push(`missing enum ${enumName}`);
        continue;
      }

      if (
        JSON.stringify(normalize(actualValues)) !==
        JSON.stringify(normalize(expectedValues))
      ) {
        enumErrors.push(
          `enum ${enumName} values mismatch: expected ${expectedValues.join(
            ", ",
          )}; got ${actualValues.join(", ")}`,
        );
      }
    }

    let migrationCount: number | null = null;
    try {
      const migrationResult = await client.query<{ count: string }>(
        "select count(*)::text as count from drizzle.__drizzle_migrations",
      );
      migrationCount = Number(migrationResult.rows[0]?.count ?? 0);
    } catch {
      // The migration metadata schema is created when the first migration is applied.
    }

    console.log(`Tables found: ${actualTables.length} (${actualTables.join(", ")})`);
    console.log(`Enums found: ${actualEnums.size}`);
    console.log(
      `Migrations applied: ${
        migrationCount === null ? "metadata table not found" : migrationCount
      }`,
    );

    if (missingTables.length > 0) {
      throw new Error(`Missing tables: ${missingTables.join(", ")}`);
    }

    if (enumErrors.length > 0) {
      throw new Error(enumErrors.join("; "));
    }

    console.log("Database check passed.");
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Database check failed: ${message}`);
  process.exitCode = 1;
});
