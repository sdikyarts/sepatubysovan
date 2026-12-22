// Applies db/migrations/*.sql in order, once each, to the branch in DATABASE_URL_UNPOOLED
// (direct connection: migrations must not go through the pooler).
// Usage: node --env-file=.env.local scripts/migrate.mjs
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
  const files = (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort((a, b) => a.localeCompare(b)); // 001_, 002_, ... in order
  for (const file of files) {
    if (done.has(file)) continue;
    await client.query("begin");
    await client.query(await readFile(`db/migrations/${file}`, "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [file]);
    await client.query("commit");
    console.log(`applied ${file}`);
  }
  console.log(`branch ${process.env.NEON_BRANCH ?? "?"}: up to date (${files.length} migration(s))`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
} finally {
  await client.end();
}
