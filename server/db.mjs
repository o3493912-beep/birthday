import { readFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { homedir } from "node:os";
import { X509Certificate } from "node:crypto";
export const dir = resolve(
  process.env.MLW_DATA || resolve(homedir(), ".mlw-console"),
);
// Supabase Studio's production database CA, scoped to Supabase PostgreSQL.
// An explicit MLW_CA replaces this default and must never silently fall back.
export async function databaseTls(host, override = process.env.MLW_CA) {
  const ssl = { rejectUnauthorized: true };
  const supabase =
    /^(?:db\.[a-z0-9-]+\.supabase\.co|aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com)$/i.test(
      host,
    );
  if (!override && !supabase) return ssl;
  const path = override || new URL("./prod-ca-2021.crt", import.meta.url);
  try {
    const pem = await readFile(path, "utf8");
    const blocks = pem.match(
      /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g,
    );
    if (!blocks?.length || pem.includes("PRIVATE KEY")) throw Error();
    for (const block of blocks) {
      const cert = new X509Certificate(block);
      if (
        !cert.ca ||
        Date.parse(cert.validFrom) > Date.now() ||
        Date.parse(cert.validTo) <= Date.now()
      )
        throw Error();
    }
    return { ...ssl, ca: blocks };
  } catch {
    throw Object.assign(
      new Error(
        override
          ? "Check MLW_CA. It must point to a readable, valid PEM CA certificate."
          : "Supabase database CA missing or expired. Refresh it from Database Settings.",
      ),
      { safe: true },
    );
  }
}
export async function database(connection = process.env.DATABASE_URL) {
  if (connection) {
    const { Pool } = await import("pg");
    const url = new URL(connection);
    if (url.search)
      throw Error(
        "Use a direct or session-pooler Postgres URL without parameters",
      );
    const pool = new Pool({
      connectionString: url.href,
      ssl: await databaseTls(url.hostname),
      max: 5,
      connectionTimeoutMillis: 7000,
    });
    pool.on("error", () => console.error("PostgreSQL connection interrupted"));
    return {
      query: (...args) => pool.query(...args),
      async transaction(fn) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const result = await fn(c);
          await c.query("commit");
          return result;
        } catch (e) {
          await c.query("rollback");
          throw e;
        } finally {
          c.release();
        }
      },
      close: () => pool.end(),
    };
  }
  if (process.env.NODE_ENV === "production")
    throw Error("DATABASE_URL required");
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(resolve(dir, "db"));
  if (
    !(await db.query("select to_regclass('mlw.sessions') as name")).rows[0].name
  ) {
    const sql = await readFile(
      new URL(
        "../supabase/migrations/20261227000100_monitor.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await db.transaction((tx) => tx.exec(sql));
  }
  return db;
}
