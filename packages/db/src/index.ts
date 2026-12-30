import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

export function createPool(connectionString?: string): Pool {
  const url =
    connectionString ??
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/exams";

  return new Pool({
    connectionString: url,
    max: 10,
  });
}

export function getDb(connectionString?: string) {
  const pool = globalForDb.pool ?? createPool(connectionString);
  if (process.env.NODE_ENV !== "production") {
    globalForDb.pool = pool;
  }
  return drizzle(pool, { schema });
}

export const db = getDb();

export * from "./schema.js";
export * from "./search.js";
