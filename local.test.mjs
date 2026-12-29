import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { TOTP, Secret } from "otpauth";

test("local launcher serves the monitored build and a separate protected dashboard", async (t) => {
  delete process.env.DATABASE_URL;
  process.env.NODE_ENV = "development";
  await mkdir("test-results-console", { recursive: true });
  process.env.MLW_DATA = await mkdtemp(
    resolve("test-results-console", "launcher-"),
  );
  const { credentials } = await import("./setup.mjs");
  const password = randomBytes(32).toString("hex");
  const token = new TOTP({ secret: new Secret({ size: 20 }) });
  await writeFile(
    resolve(process.env.MLW_DATA, "owner.json"),
    JSON.stringify(
      credentials("owner", "owner", password, token.secret.base32),
    ),
  );
  const { startPair } = await import("./pair.mjs");
  const ports = { adminPort: 5294, gamePort: 5291 };
  const { run } = await import("./local.mjs");
  const { stop } = await run(ports);
  t.after(stop);
  const admin = "http://127.0.0.1:5294";
  assert.equal((await fetch(admin)).status, 200);
  const headers = {
    origin: admin,
    "x-mlw-admin": "1",
    "content-type": "application/json",
  };
  assert.equal((await fetch(admin + "/report", { headers })).status, 401);
  const auth = await fetch(admin + "/login", {
    method: "POST",
    headers,
    body: JSON.stringify({ name: "owner", password, code: token.generate() }),
  });
  assert.equal(auth.status, 200);
  const game = "http://127.0.0.1:5291/birthday/";
  const html = await (await fetch(game)).text();
  const entry = html.match(/src="([^"]+\.js)"/)[1];
  const script = await (await fetch(new URL(entry, game))).text();
  const chunk = script.match(/game-[\w-]+\.js/)[0];
  const response = await fetch(game + "assets/" + chunk);
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes(admin));
  await assert.rejects(startPair(ports), /5294 is busy/);
  process.emit("SIGINT");
  await Promise.all([stop(), stop()]);
  const failed = {
    ...ports,
    cloud: true,
    connect: async () => {
      throw Error("Connection failed");
    },
  };
  await assert.rejects(startPair(failed), /Connection failed/);
  await assert.rejects(startPair(failed), /Connection failed/);
});
