import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { target, migrate, verify } from "./cloud.mjs";
test("cloud project and TLS parameter guard", () => {
  const direct =
    "postgresql://postgres:example@db.xflwtqkckavcadeddgyq.supabase.co:5432/postgres";
  const pool =
    "postgresql://postgres.xflwtqkckavcadeddgyq:example@aws-0-eu-west-1.pooler.supabase.com:5432/postgres";
  for (const url of [direct, pool]) {
    assert.equal(target(url, "postgres").href, url);
    for (const bad of [
      url + "?sslmode=disable",
      url.replace("5432", "6543"),
      url.replace("xflwtqkckavcadeddgyq", "other"),
      url.replace("example", "sb_secret_invalid"),
    ])
      assert.throws(() => target(bad, "postgres"));
    assert.throws(() => target(url, "mlw_app"));
  }
});
test("cloud migration rollback, re-run, data protection and restricted login", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "create role anon; create role authenticated; create role service_role;",
  );
  const key = randomBytes(36).toString("base64url");
  await assert.rejects(
    db.transaction(async (tx) => {
      await migrate(tx, key);
      throw Error("rollback test");
    }),
    /rollback test/,
  );
  assert.equal(await db.transaction((tx) => migrate(tx, key)), true);
  assert.equal(await db.transaction((tx) => migrate(tx, key)), false);
  for (const role of ["anon", "authenticated", "service_role"]) {
    await db.exec("set role " + role);
    await assert.rejects(db.query("select * from mlw.events"), {
      code: "42501",
    });
    await db.exec("reset role");
  }
  await db.exec("set role mlw_app");
  await verify(db);
  await db.query("insert into mlw.audit(actor,action) values ('test','test')");
  await assert.rejects(db.query("delete from mlw.audit"), { code: "42501" });
});
