import "./load-env";

import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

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

async function confirmDestructiveReset(target: string) {
  const force = process.argv.includes("--force");
  const isProduction = process.env.NODE_ENV === "production";
  const allowProductionReset = process.env.ALLOW_PROD_RESET === "1";

  if (isProduction && !allowProductionReset) {
    throw new Error(
      "Refusing to reset a production database. Set ALLOW_PROD_RESET=1 to override.",
    );
  }

  console.log(`WARNING: this will drop all data in ${target}.`);

  if (force) {
    return;
  }

  if (!input.isTTY) {
    throw new Error(
      "Refusing to reset without a TTY. Re-run with --force to confirm non-interactively.",
    );
  }

  const readline = createInterface({ input, output });
  const answer = await readline.question("Type RESET to continue: ");
  readline.close();

  if (answer.trim() !== "RESET") {
    throw new Error("Reset cancelled.");
  }
}

async function main() {
  const connectionString = getDirectUrl();
  const target = describeTarget(connectionString);

  await confirmDestructiveReset(target);

  const client = new Client({ connectionString });

  try {
    await client.connect();

    await client.query("drop schema if exists public cascade");
    await client.query("create schema public");
    await client.query("grant usage on schema public to public");
    await client.query("drop schema if exists drizzle cascade");

    console.log("Schemas recreated. Applying migrations...");

    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle" });

    console.log(`Database reset complete: ${target}`);
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Database reset failed: ${message}`);
  process.exitCode = 1;
});
