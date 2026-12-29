import { readFile, mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { spawnSync } from "node:child_process";
import { isatty } from "node:tty";
import { resolve } from "node:path";
import { database } from "./db.mjs";

export const project = "https://xflwtqkckavcadeddgyq.supabase.co";
const ref = new URL(project).hostname.split(".")[0];
const folder = resolve(homedir(), ".mlw-console");
const file = resolve(folder, ref + ".env");
const tables = [
  "installations",
  "sessions",
  "intervals",
  "events",
  "commands",
  "audit",
  "admin_sessions",
  "mfa_steps",
];
function requireSafe(value, message) {
  if (!value) throw Object.assign(new Error(message), { safe: true });
}
export function target(value, role) {
  requireSafe(
    value,
    "Missing database connection. Run npm run db:setup first.",
  );
  let url;
  try {
    url = new URL(value);
  } catch {
    requireSafe(false, "Invalid PostgreSQL URI.");
  }
  const direct = url.hostname === "db." + ref + ".supabase.co";
  const pool = /^aws-\d+-[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname);
  requireSafe(
    (direct || pool) &&
      ["postgres:", "postgresql:"].includes(url.protocol) &&
      url.username === role + (pool ? "." + ref : "") &&
      url.port === "5432" &&
      url.pathname === "/postgres" &&
      !url.search &&
      !url.hash &&
      url.password &&
      !/^(sb_|\[)/.test(decodeURIComponent(url.password)),
    "Expected the selected project's PostgreSQL direct or session pooler URI, port 5432, without query parameters.",
  );
  return url;
}
async function runtimeUrl(owner) {
  let value = process.env.DATABASE_URL;
  if (!value) {
    try {
      const { parseEnv } = await import("node:util");
      value = parseEnv(await readFile(file, "utf8")).DATABASE_URL;
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
      if (owner) {
        const next = new URL(owner);
        next.username = owner.username.replace("postgres", "mlw_app");
        next.password = randomBytes(36).toString("base64url");
        await mkdir(folder, { recursive: true, mode: 0o700 });
        await writeFile(file, "DATABASE_URL=" + next.href + "\n", {
          mode: 0o600,
          flag: "wx",
        });
        value = next.href;
      }
    }
  }
  const url = target(value, "mlw_app");
  requireSafe(
    !owner || url.host === owner.host,
    "Different runtime and migration hosts. Check private settings.",
  );
  return url;
}
export async function migrate(tx, password) {
  const sql = async (path) =>
    readFile(new URL("../supabase/" + path, import.meta.url), "utf8");
  await tx.query("select pg_advisory_xact_lock(761205120)");
  const {
    rows: [state],
  } = await tx.query(
    "select to_regnamespace('mlw') is not null as schema_exists, to_regrole('mlw_runtime') is not null as runtime_exists, to_regrole('mlw_app') is not null as login_exists",
  );
  if (state.schema_exists || state.runtime_exists || state.login_exists) {
    requireSafe(
      state.schema_exists && state.runtime_exists && state.login_exists,
      "Partial or conflicting installation. No changes made.",
    );
    return false;
  }
  requireSafe(
    /^[a-zA-Z0-9_-]{32,128}$/.test(password),
    "Use a generated runtime password.",
  );
  const schema = await sql("migrations/20261227000100_monitor.sql");
  const runtime = (await sql("runtime.sql"))
    .replace(/^begin;\s*$/im, "")
    .replace(/^commit;\s*$/im, "");
  const exec = (statement) =>
    tx.exec ? tx.exec(statement) : tx.query(statement);
  await exec(schema);
  await exec(runtime);
  // Bind the password separately, never concatenate it into the submitted DDL.
  await tx.query("select set_config('mlw.bootstrap', $1, true)", [password]);
  await exec(`do $$ begin
 execute format('create role mlw_app login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls password %L',current_setting('mlw.bootstrap'));
 end $$;
 grant mlw_runtime to mlw_app;`);
  return true;
}
export async function verify(db) {
  const {
    rows: [row],
  } =
    await db.query(`select current_user as actor, not rolsuper and not rolbypassrls and not rolcreaterole as restricted,
 has_schema_privilege('mlw','usage') as can_use,
 has_table_privilege('mlw.audit','delete') as can_delete,
 has_table_privilege('mlw.events','update') as can_rewrite
 from pg_roles where rolname=current_user`);
  requireSafe(
    row?.actor === "mlw_app" &&
      row.restricted &&
      row.can_use &&
      !row.can_delete &&
      !row.can_rewrite,
    "Unexpected runtime privileges.",
  );
  const { rows } = await db.query(
    `select relname from pg_class where relnamespace='mlw'::regnamespace and relrowsecurity and has_table_privilege(oid,'SELECT') and has_table_privilege(oid,'INSERT')`,
  );
  requireSafe(
    tables.every((t) => rows.some((x) => x.relname === t)),
    "Missing tables, permissions or row security.",
  );
  await db.query("select 1 from mlw.sessions limit 0");
}
// Console.ReadKey(true) keeps the Windows password off the screen and out
// of command arguments and shell history. Only the parent reads the pipe.
function windowsInput(hidden) {
  const code = hidden
    ? `
    $value = New-Object System.Text.StringBuilder
    while ($true) {
      $key = [Console]::ReadKey($true)
      if ($key.Key -eq 'Enter') { break }
      if ($key.Key -eq 'Escape') { exit 1 }
      if ($key.Key -eq 'Backspace') {
        if ($value.Length) { $value.Length -= 1 }
      } elseif (![char]::IsControl($key.KeyChar)) {
        [void]$value.Append($key.KeyChar)
      }
    }
    [Console]::Write($value.ToString())
  `
    : `
    $line = [Console]::ReadLine()
    if ($null -eq $line) { exit 1 }
    [Console]::Write($line)
  `;
  const result = spawnSync(
    resolve(
      process.env.SystemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    ),
    [
      "-NoLogo",
      "-NoProfile",
      "-Command",
      "$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);" +
        code,
    ],
    { stdio: ["inherit", "pipe", "pipe"], encoding: "utf8" },
  );
  requireSafe(result.status === 0, "Console input cancelled or unavailable.");
  return result.stdout;
}
export async function ask(prompt, hidden = false) {
  if (process.platform === "win32") {
    process.stdout.write(prompt);
    return windowsInput(hidden);
  }
  if (hidden) process.stdout.write(prompt);
  const terminal = createInterface({
    input: process.stdin,
    terminal: true,
    historySize: 0,
    output: hidden
      ? new Writable({
          write(_chunk, _encoding, done) {
            done();
          },
        })
      : process.stdout,
  });
  try {
    return await new Promise((resolve, reject) => {
      const cancel = () =>
        reject(Object.assign(new Error("Input cancelled."), { safe: true }));
      terminal.once("SIGINT", cancel);
      terminal.once("close", cancel);
      terminal.question(hidden ? "" : prompt, resolve);
    });
  } finally {
    terminal.close();
  }
}
async function promptOwner() {
  requireSafe(
    isatty(0) && isatty(1),
    "Run setup in a private interactive terminal.",
  );
  try {
    const host = (
      await ask("Session pooler hostname only (Enter for direct IPv6): ")
    ).trim();
    const user = host ? "postgres." + ref : "postgres";
    const url = target(
      "postgresql://" +
        user +
        ":temporary@" +
        (host || "db." + ref + ".supabase.co") +
        ":5432/postgres",
      "postgres",
    );
    requireSafe(
      !host || host === url.hostname,
      "Use the pooler hostname alone.",
    );
    const password = await ask(
      "PostgreSQL database password (hidden, never an API key): ",
      true,
    );
    requireSafe(password.length > 0, "Empty password.");
    url.password = encodeURIComponent(password);
    return target(url.href, "postgres");
  } finally {
    process.stdout.write("\n");
  }
}
// The paired launcher only needs the restricted runtime login. Never migrate
// or fall back to the embedded database when a cloud connection fails.
export async function openCloud() {
  const url = await runtimeUrl();
  const db = await database(url.href);
  try {
    await verify(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
async function main(mode) {
  if (mode === "setup" && process.argv.length > 3) {
    requireSafe(
      process.argv.length === 4 && process.argv[3] === "--test-input",
      "Unknown setup option. Use --test-input to test without connecting.",
    );
    console.log("Input test only. Use a dummy password.");
    await promptOwner();
    console.log(
      "Input accepted. No database connection or migration attempted.",
    );
    return;
  }
  requireSafe(
    ["setup", "migrate", "check", "admin"].includes(mode),
    "Use migrate, check or admin.",
  );
  const owner =
    mode === "setup"
      ? await promptOwner()
      : mode === "migrate"
        ? target(process.env.MIGRATION_DATABASE_URL, "postgres")
        : null;
  if (owner) {
    const db = await database(owner.href);
    try {
      const {
        rows: [existing],
      } = await db.query(
        "select to_regrole('mlw_app') is not null as registered",
      );
      const app = await runtimeUrl(existing.registered ? null : owner);
      const changed = await db.transaction((tx) =>
        migrate(tx, decodeURIComponent(app.password)),
      );
      console.log(
        changed
          ? "Migration committed."
          : "Existing installation left unchanged.",
      );
    } finally {
      await db.close();
    }
  }
  const db = await openCloud();
  try {
    console.log("Verified restricted dashboard connection to", project);
    if (mode === "admin") {
      requireSafe(
        process.env.NODE_ENV !== "production",
        "Use npm run admin for production.",
      );
      process.env.ADMIN_ORIGIN = "http://127.0.0.1:5194";
      process.env.GAME_ORIGINS = "http://127.0.0.1:5191";
      const { serve } = await import("./index.mjs");
      const { once } = await import("node:events");
      const server = serve(db);
      server.listen(5194, "127.0.0.1");
      await once(server, "listening");
      console.log("Local dashboard:", process.env.ADMIN_ORIGIN);
      for (const sig of ["SIGTERM", "SIGINT"])
        process.once(sig, () => server.close());
      await once(server, "close");
    }
  } finally {
    await db.close();
  }
}
if (import.meta.main)
  main(process.argv[2]).catch((e) => {
    console.error(
      e.safe
        ? e.message
        : [
              "SELF_SIGNED_CERT_IN_CHAIN",
              "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
              "CERT_HAS_EXPIRED",
              "ERR_TLS_CERT_ALTNAME_INVALID",
              "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
            ].includes(e.code)
          ? "Database TLS verification failed. Check the hostname and MLW_CA. Run npm run db:tls to verify the session pooler."
          : "Cloud operation failed. Check connectivity, TLS and credentials.",
      /^[A-Z0-9_]{3,35}$/.test(e.code) ? e.code : "",
    );
    process.exitCode = 1;
  });
