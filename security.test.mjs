import test from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync } from "node:crypto";
import { fixture } from "./fixture.mjs";
import { visitsURL, checkPages } from "../server/pages-guard.mjs";

test("Pages requires the approved visits deployment and a clean artifact", async () => {
  const url = visitsURL(process.env.VITE_VISITS_URL);
  for (const other of [
    undefined,
    "",
    url + "?token=test",
    url.replace("/exec", "/dev"),
    "https://example.org",
    url.replace("/s/", "/s/other"),
  ])
    assert.throws(() => visitsURL(other));
  await checkPages("dist", url);
});

test("Script fails closed on missing settings and denies unauthenticated reads", async () => {
  const f = await fixture();
  for (const key of ["SHEET_ID", "VISITS_CONFIG"]) {
    const old = f.props[key];
    delete f.props[key];
    for (const action of ["login", "visits", "write"])
      assert.deepEqual(f.post({ action }), { status: 503 });
    f.props[key] = old;
  }
  assert.deepEqual(f.post({ action: "visits" }), { status: 401 });
  assert.deepEqual(f.post({ action: "write" }), { status: 400 });
  assert.deepEqual(f.post({ action: "delete" }), { status: 400 });
  assert.equal(f.rows.length, 0);
});

test("Owner verification requires both factors, rejects replays and limits failures", async () => {
  const f = await fixture();
  const proof = pbkdf2Sync(
    f.password,
    "mlw-visits-reader-v1",
    600000,
    64,
    "sha256",
  )
    .subarray(32)
    .toString("hex");
  const p = { action: "login", name: "owner", proof, code: f.otp.generate() };
  for (const change of [
    { code: "" },
    { name: "viewer" },
    { proof: "0".repeat(64) },
  ]) {
    assert.deepEqual(f.post({ ...p, ...change }), { status: 401 });
  }
  const login = f.post(p);
  assert.equal(login.status, 200);
  assert.deepEqual(f.post(p), { status: 401 });
  const read = { action: "visits", token: login.token };
  assert.equal(f.post(read).status, 200);
  assert.ok(!f.props.VISITS_SESSION.includes(login.token));
  assert.equal(f.post({ action: "logout", token: login.token }).status, 200);
  assert.equal(f.post(read).status, 401);
  f.props.VISITS_FAILURES = JSON.stringify({
    window: Math.floor(Date.now() / 60000),
    count: 8,
  });
  assert.deepEqual(f.post(p), { status: 429 });
});
