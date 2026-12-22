import { vi } from "vitest";

type Result = { rows: unknown[]; rowCount?: number };
type Handler = (sql: string, params: unknown[]) => Result | undefined;

/**
 * Stand-in for lib/db in unit tests. `answer` gets each SQL string and its parameters and
 * returns the rows that query should see; unanswered queries return no rows. Every call
 * is recorded in `calls` so tests can check what was written.
 */
export function createFakeDb() {
  let answer: Handler = () => undefined;
  const calls: { sql: string; params: unknown[] }[] = [];
  const query = vi.fn(async (sql: string, params: unknown[] = []) => {
    calls.push({ sql, params });
    const result = answer(sql, params) ?? { rows: [] };
    return { rowCount: result.rows.length, ...result };
  });
  const client = { query, release: vi.fn() };
  return {
    db: { query, connect: vi.fn(async () => client) },
    client,
    calls,
    answer(handler: Handler) {
      answer = handler;
    },
    /** SQL statements run so far, whitespace collapsed, for readable assertions. */
    statements() {
      return calls.map((c) => c.sql.replace(/\s+/g, " ").trim());
    },
  };
}
