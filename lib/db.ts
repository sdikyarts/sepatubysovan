import "server-only";
import { Pool } from "pg";

// node-postgres over the pooled DATABASE_URL (PgBouncer). One pool per server process;
// in dev, reuse it across hot reloads instead of opening a new pool each time.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export const db =
  globalForDb.pgPool ??
  new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = db;

/** ILIKE pattern matching `text` anywhere, with \, % and _ escaped so they match literally. */
export function containsPattern(text: string) {
  return "%" + text.replace(/[\\%_]/g, (c) => "\\" + c) + "%";
}
