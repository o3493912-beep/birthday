import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, writeFile, mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { TOTP, Secret } from "otpauth";
import { ingest, report, command, expire } from "./monitor.mjs";
delete process.env.DATABASE_URL;
process.env.NODE_ENV = "test";
const origin = "http://127.0.0.1:5264";
process.env.ADMIN_ORIGIN = origin;
process.env.GAME_ORIGINS = "http://127.0.0.1:5261";
await mkdir("test-results-console", { recursive: true });
process.env.MLW_DATA = await mkdtemp(resolve("test-results-console", "run-"));
const { database } = await import("./db.mjs");
const { credentials } = await import("./setup.mjs");
const { serve } = await import("./index.mjs");
const key = () => randomBytes(32).toString("hex");
const packet = () => ({
  id: randomUUID(),
  tab: randomUUID(),
  seq: 1,
  hidden: false,
  idle: 0,
  profile: { money: 25, day: 1, xp: 0, crystals: 0 },
  device: { model: "", os: "", browser: "", type: "phone" },
  events: [],
  receipts: [],
});
test("migration, heartbeat, isolated sessions, replay, commands, timeout, statistics and permissions", async (t) => {
  const db = await database();
  t.after(() => db.close());
  await db.exec(
    await readFile(new URL("../supabase/runtime.sql", import.meta.url), "utf8"),
  );
  await db.exec("set role mlw_runtime");
  await assert.rejects(db.query("delete from mlw.audit"), { code: "42501" });
  await assert.rejects(db.query("update mlw.events set kind='changed'"), {
    code: "42501",
  });
  const a = key(),
    b = key(),
    p = packet();
  const initial = await report(db, new URLSearchParams());
  assert.equal(initial.players.length, 0);
  const { installation } = await ingest(db, a, p);
  assert.equal((await ingest(db, a, p)).duplicate, true);
  await assert.rejects(ingest(db, b, p), { status: 409 });
  const event = {
    id: randomUUID(),
    session: p.id,
    at: Date.now(),
    kind: "buy:Milk",
    changes: { money: [25, 22] },
  };
  p.events = [event, event];
  p.seq++;
  await ingest(db, a, p);
  const second = packet();
  await ingest(db, a, second);
  const other = await ingest(db, b, packet());
  assert.notEqual(other.installation, installation);
  const params = new URLSearchParams({ id: installation });
  const result = await report(db, params);
  assert.equal(result.events.length, 1);
  assert.equal(result.sessions.length, 2);
  assert.equal(result.players.find((x) => x.id === installation).live, 2);
  second.seq++;
  second.end = "pagehide";
  await ingest(db, a, second);
  second.seq++;
  second.end = "";
  second.resume = true;
  await ingest(db, a, second);
  assert.equal((await report(db, params)).sessions.length, 2);
  const grant = {
    id: randomUUID(),
    target: installation,
    operation: "money",
    amount: 30,
    detail: "",
    note: "QA",
  };
  await command(db, "owner", grant);
  assert.equal((await command(db, "owner", grant)).duplicate, true);
  p.seq++;
  assert.equal((await ingest(db, a, p)).pending.length, 0);
  second.seq++;
  second.end = "pagehide";
  await ingest(db, a, second);
  p.seq++;
  assert.equal((await ingest(db, a, p)).pending.length, 1);
  p.seq++;
  p.receipts = [{ id: grant.id, ok: true, before: 22, after: 52 }];
  assert.equal((await ingest(db, a, p)).pending.length, 0);
  const done = await report(db, params);
  assert.equal(done.commands[0].status, "applied");
  assert.ok(done.stats.length > 0);
  await db.query(
    "update mlw.sessions set seen=now()-interval '130 seconds' where id=$1",
    [p.id],
  );
  await expire(db);
  p.seq++;
  assert.equal((await ingest(db, a, p)).restart, true);
  assert.equal(
    (await report(db, params)).sessions.find((s) => s.id === p.id).reason,
    "timeout",
  );
  await command(db, "owner", {
    ...grant,
    operation: "pause",
    amount: 1,
    id: randomUUID(),
  });
  assert.equal((await ingest(db, a, second)).paused, true);
  await assert.rejects(
    ingest(db, key(), { ...packet(), profile: { pw: "excluded" } }),
    { status: 400 },
  );
  const srv = serve(db);
  await new Promise((resolve) => srv.listen(5264, "127.0.0.1", resolve));
  t.after(() => srv.close());
  const token = new TOTP({ secret: new Secret({ size: 20 }) }),
    password = key();
  await writeFile(
    resolve(process.env.MLW_DATA, "reader.json"),
    JSON.stringify(
      credentials("reader", "viewer", password, token.secret.base32),
    ),
  );
  const call = (path, data, cookie = "", source = origin) =>
    fetch(origin + path, {
      method: data ? "POST" : "GET",
      headers: {
        "X-MLW-Admin": "1",
        "Content-Type": "application/json",
        origin: source,
        cookie,
      },
      body: JSON.stringify(data),
    });
  assert.equal((await call("/report")).status, 401);
  const login = { name: "reader", password, code: token.generate() };
  assert.equal(
    (await call("/login", { ...login, password: "wrong" })).status,
    401,
  );
  const auth = await call("/login", login);
  assert.equal(auth.status, 200);
  assert.equal((await call("/login", login)).status, 401);
  const cookie = auth.headers.get("set-cookie").split(";")[0];
  assert.equal((await call("/report", undefined, cookie)).status, 200);
  assert.equal((await call("/command", grant, cookie)).status, 403);
  assert.equal(
    (await call("/report", undefined, cookie, "https://other.invalid")).status,
    403,
  );
  assert.equal((await call("/logout", {}, cookie)).status, 200);
  assert.equal((await call("/report", undefined, cookie)).status, 401);
});
