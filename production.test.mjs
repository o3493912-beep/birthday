import test from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { TOTP, Secret } from "otpauth";
import { PGlite } from "@electric-sql/pglite";
import { credentials } from "./setup.mjs";
import { productionConfig, httpsOrigin } from "./production.mjs";
const admin = "https://mlw-test.onrender.com",
  game = "https://o3493912-beep.github.io";
const password = randomBytes(24).toString("hex");
const otp = new TOTP({ secret: new Secret({ size: 20 }) });
const owner = credentials("owner", "owner", password, otp.secret.base32);
const viewer = credentials("viewer", "viewer", password, otp.secret.base32);
const env = {
  NODE_ENV: "production",
  DATABASE_URL: "test-only",
  RENDER_EXTERNAL_URL: admin,
  GAME_ORIGINS: game,
  MLW_ADMIN_ACCOUNTS: JSON.stringify([owner, viewer]),
};

test("HTTPS origins and private admin configuration fail closed", () => {
  assert.equal(productionConfig(env).origin, admin);
  assert.equal(
    productionConfig({ ...env, MLW_ADMIN_ACCOUNTS: JSON.stringify(owner) })
      .accounts.size,
    1,
  );
  for (const url of [
    undefined,
    "*",
    game + "/birthday/",
    game + "/",
    "http://localhost",
    "https://*.onrender.com",
    "https://host:secret@example.org",
    "https://example.org?token=x",
    "https://127.0.0.1",
  ])
    assert.throws(() => httpsOrigin(url));
  for (const change of [
    { ADMIN_ORIGIN: game },
    { GAME_ORIGINS: "*" },
    { MLW_ADMIN_ACCOUNTS: "invalid" },
    { MLW_ADMIN_ACCOUNTS: JSON.stringify(viewer) },
    { DATABASE_URL: "" },
    { MIGRATION_DATABASE_URL: "unexpected" },
    { NODE_TLS_REJECT_UNAUTHORIZED: "0" },
  ])
    assert.throws(() => productionConfig({ ...env, ...change }));
});

test("production host, health, origin policy, cookie, replay, roles and tracking", async (t) => {
  Object.assign(process.env, env, { ADMIN_ORIGIN: admin });
  delete process.env.MIGRATION_DATABASE_URL;
  const { serve } = await import("./index.mjs");
  const db = new PGlite();
  await db.exec(
    await readFile(
      new URL(
        "../supabase/migrations/20261227000100_monitor.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await db.exec(
    await readFile(new URL("../supabase/runtime.sql", import.meta.url), "utf8"),
  );
  await db.exec("set role mlw_runtime");
  const server = serve(db);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await db.close();
  });
  function call(
    path,
    {
      origin = admin,
      host = new URL(admin).host,
      body,
      cookie = "",
      method = body ? "POST" : "GET",
      headers = {},
    } = {},
  ) {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          port: server.address().port,
          path,
          method,
          headers: {
            Host: host,
            Origin: origin,
            "X-MLW-Admin": "1",
            "Content-Type": "application/json",
            cookie,
            ...headers,
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, data }),
          );
        },
      );
      req.on("error", reject);
      req.end(body ? JSON.stringify(body) : undefined);
    });
  }
  assert.equal((await call("/healthz")).status, 200);
  assert.equal((await call("/", { host: "spoof.example.org" })).status, 403);
  assert.equal((await call("/report")).status, 401);
  assert.equal((await call("/owner.json")).status, 401);
  assert.equal(
    (await call("/track", { method: "OPTIONS", origin: game + ".invalid" }))
      .status,
    403,
  );
  const preflight = await call("/track", { method: "OPTIONS", origin: game });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers["access-control-allow-origin"], game);
  assert.equal(
    preflight.headers["access-control-allow-credentials"],
    undefined,
  );
  const packet = {
    id: randomUUID(),
    tab: randomUUID(),
    seq: 1,
    hidden: false,
    idle: 0,
    profile: { money: 25, day: 1, xp: 0, crystals: 0 },
    device: { model: "", browser: "", os: "", type: "phone" },
    events: [],
    receipts: [],
  };
  const tracking = await call("/track", {
    origin: game,
    headers: { Authorization: "Bearer " + randomBytes(32).toString("hex") },
    body: packet,
  });
  assert.equal(tracking.status, 200);
  assert.equal((await call("/me/visits", { origin: game })).status, 401);
  assert.equal(
    (
      await call("/me/login", {
        origin: "https://untrusted.example",
        method: "OPTIONS",
      })
    ).status,
    403,
  );
  const miniLogin = await call("/me/login", {
    origin: game,
    body: { name: "viewer", password, code: otp.generate() },
  });
  assert.equal(miniLogin.status, 200);
  assert.equal(miniLogin.headers["set-cookie"], undefined);
  const token = JSON.parse(miniLogin.data).token;
  const headers = { Authorization: "Bearer " + token };
  const visits = await call("/me/visits", { origin: game, headers });
  assert.equal(visits.status, 200);
  assert.equal(JSON.parse(visits.data).visits.length, 1);
  assert.ok(!/installation|money|credential|profile/.test(visits.data));
  assert.equal(
    (await call("/report", { cookie: "__Host-mlw=" + token })).status,
    401,
  );
  assert.equal(
    (await call("/command", { cookie: "__Host-mlw=" + token, body: {} }))
      .status,
    401,
  );
  assert.equal(
    (await call("/me/logout", { origin: game, headers, body: {} })).status,
    200,
  );
  assert.equal(
    (await call("/me/visits", { origin: game, headers })).status,
    401,
  );
  for (const name of ["viewer", "owner"]) {
    const body = {
      name,
      password,
      code: otp.generate({ timestamp: Date.now() + 30000 }),
    };
    const login = await call("/login", { body });
    assert.equal(login.status, 200);
    assert.equal((await call("/login", { body })).status, 401);
    const header = login.headers["set-cookie"][0];
    for (const flag of [
      "__Host-mlw=",
      "HttpOnly",
      "SameSite=Strict",
      "Secure",
      "Path=/",
    ])
      assert.ok(header.includes(flag));
    assert.ok(!header.includes("Domain="));
    const cookie = header.split(";")[0];
    const report = await call("/report", { cookie });
    assert.equal(report.status, 200);
    assert.equal(
      JSON.parse(report.data).players[0].id,
      JSON.parse(tracking.data).installation,
    );
    assert.ok(!report.data.includes(owner.secret));
    assert.equal((await call("/report", { origin: game, cookie })).status, 403);
    assert.equal(
      (await call("/command", { cookie, body: {} })).status,
      name === "owner" ? 400 : 403,
    );
    assert.equal((await call("/logout", { cookie, body: {} })).status, 200);
    assert.equal((await call("/report", { cookie })).status, 401);
  }
});
