// Opt-in Windows diagnostic. The HTTPS listeners only accept this PC in this test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:https";
import { homedir } from "node:os";
import { mkdtemp, mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { TOTP, Secret } from "otpauth";
import { address, sameWifi } from "./wifi.mjs";
import { startPair } from "./pair.mjs";

test("only local subnet IPv4", () => {
  assert.ok(sameWifi("192.168.10.22"));
  for (const ip of [
    "192.168.11.1",
    "192.168.10.256",
    "10.0.0.1",
    "192.168.10.255",
    "::1",
    "203.0.113.7",
  ])
    assert.equal(sameWifi(ip), false);
});
test("local Wi-Fi HTTPS game and dashboard, verified CA, cookies, CORS, login and shutdown", async (t) => {
  assert.ok(process.env.NODE_TEST_CONTEXT);
  delete process.env.DATABASE_URL;
  process.env.NODE_ENV = "test";
  const ca = await readFile(
    resolve(
      homedir(),
      ".mlw-console",
      "wifi-" + address,
      "MyLittleWorld-WiFi.crt",
    ),
  );
  await mkdir("test-results-console", { recursive: true });
  process.env.MLW_DATA = await mkdtemp(
    resolve("test-results-console", "wifi-"),
  );
  const { credentials } = await import("./setup.mjs");
  const { database } = await import("./db.mjs");
  const file = resolve(process.env.MLW_DATA, "viewer.json");
  const password = randomBytes(20).toString("hex");
  const otp = new TOTP({ secret: new Secret({ size: 20 }) });
  await writeFile(
    file,
    JSON.stringify(
      credentials("viewer", "viewer", password, otp.secret.base32),
    ),
  );
  t.after(() => unlink(file));
  const pair = await startPair({
    wifi: true,
    adminPort: 5394,
    gamePort: 5391,
    connect: () => database(),
  });
  t.after(pair.stop);
  const { admin, game } = pair.wifi;
  function call(
    url,
    origin = admin,
    body = null,
    headers = {},
    method = body ? "POST" : "GET",
  ) {
    return new Promise((resolve, reject) => {
      const req = request(
        url,
        {
          ca,
          method,
          agent: false,
          headers: {
            "content-type": "application/json",
            "x-mlw-admin": "1",
            origin,
            ...headers,
          },
        },
        (res) => {
          let data = "";
          res.on("data", (b) => (data += b));
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, data }),
          );
        },
      );
      req.on("error", reject);
      req.end(body ? JSON.stringify(body) : undefined);
    });
  }
  assert.equal((await fetch(pair.game)).status, 200);
  assert.equal((await fetch(pair.admin)).status, 200);
  const html = await call(game + "/birthday/?me", game);
  assert.equal(html.status, 200);
  const script = await call(
    game + html.data.match(/src="([^"]+\.js)"/)[1],
    game,
  );
  assert.ok(script.data.includes(admin));
  assert.equal((await call(admin + "/report")).status, 401);
  assert.equal(
    (await call(admin + "/track", game, null, {}, "OPTIONS")).status,
    204,
  );
  assert.equal(
    (await call(admin + "/me/login", game, null, {}, "OPTIONS")).status,
    204,
  );
  assert.equal(
    (await call(admin + "/track", pair.admin, null, {}, "OPTIONS")).status,
    403,
  );
  await assert.rejects(
    call(admin + "/", admin, null, { host: "untrusted.example" }),
    { code: "ERR_TLS_CERT_ALTNAME_INVALID" },
  );
  assert.equal(
    (await call(admin + "/", admin, null, { host: address + ":1234" })).status,
    403,
  );
  const result = await call(admin + "/login", admin, {
    name: "viewer",
    password,
    code: otp.generate(),
  });
  assert.equal(result.status, 200);
  const cookie = result.headers["set-cookie"][0];
  assert.ok(
    cookie.startsWith("__Host-mlw=") &&
      cookie.includes("Secure") &&
      cookie.includes("HttpOnly"),
  );
  const headers = { cookie: cookie.split(";")[0] };
  assert.equal(
    (await call(admin + "/report", admin, null, headers)).status,
    200,
  );
  assert.equal((await call(admin + "/logout", admin, {}, headers)).status, 200);
  await pair.stop();
  await assert.rejects(call(admin + "/"));
  await assert.rejects(call(game + "/"));
});
