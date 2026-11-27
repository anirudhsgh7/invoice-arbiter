import "server-only";

import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

type DatabaseGlobals = {
  invoiceArbiterPool?: Pool;
  invoiceArbiterDb?: Database;
};

const globalForDb = globalThis as unknown as DatabaseGlobals;

function getConnectionString(): string {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "Database is not configured. Add DATABASE_URL to .env.local.",
    );
  }

  return connectionString;
}

export function getPool(): Pool {
  if (globalForDb.invoiceArbiterPool) {
    return globalForDb.invoiceArbiterPool;
  }

  const pool = new Pool({
    connectionString: getConnectionString(),
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  pool.on("error", (error) => {
    console.error("[db] Unexpected pool error:", error.message);
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.invoiceArbiterPool = pool;
  }

  return pool;
}

export function getDb(): Database {
  if (globalForDb.invoiceArbiterDb) {
    return globalForDb.invoiceArbiterDb;
  }

  const db = drizzle(getPool(), {
    schema,
    logger:
      process.env.DB_LOG_QUERIES === "true"
        ? {
            logQuery(query) {
              console.log("[db]", query);
            },
          }
        : false,
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.invoiceArbiterDb = db;
  }

  return db;
}
