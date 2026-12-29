import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, scryptSync } from "node:crypto";
import {
  mkdtemp,
  readFile,
  writeFile,
  readdir,
  unlink,
  rmdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Secret, TOTP } from "otpauth";
import { credentials } from "./setup.mjs";
import { resetOwner } from "./reset-owner.mjs";

test("only owner password and salt change, and failed checks leave the original intact", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "mlw-reset-"));
  const file = join(dir, "owner.json");
  t.after(async () => {
    await unlink(file);
    await rmdir(dir);
  });
  const random = () => randomBytes(24).toString("hex");
  const otp = new TOTP({ secret: new Secret({ size: 20 }) });
  const prior = random(),
    next = random();
  const original = {
    ...credentials("owner", "owner", prior, otp.secret.base32),
    extra: "unchanged",
  };
  const read = async () => JSON.parse(await readFile(file, "utf8"));
  const input =
    (...values) =>
    async () =>
      values.shift();
  await writeFile(file, JSON.stringify({ ...original, role: "viewer" }));
  await assert.rejects(resetOwner(dir, input()), /format/);
  await writeFile(file, JSON.stringify(original));
  const bad = ["000000", "111111", "222222", "333333"].find(
    (token) => otp.validate({ token, window: 1 }) === null,
  );
  await assert.rejects(resetOwner(dir, input(bad)), /Invalid Authenticator/);
  await assert.rejects(
    resetOwner(dir, input(otp.generate(), "short")),
    /16-128/,
  );
  await assert.rejects(
    resetOwner(dir, input(otp.generate(), next, prior)),
    /did not match/,
  );
  assert.deepEqual(await read(), original);
  await resetOwner(dir, input(otp.generate(), next, next));
  const result = await read();
  assert.deepEqual(
    { ...result, salt: original.salt, hash: original.hash },
    original,
  );
  assert.notEqual(result.salt, original.salt);
  const hash = (value) =>
    scryptSync(value, result.salt, 64, {
      N: 65536,
      maxmem: 128 * 1024 * 1024,
    }).toString("hex");
  assert.equal(result.hash, hash(next));
  assert.notEqual(result.hash, hash(prior));
  assert.deepEqual(await readdir(dir), ["owner.json"]);
});
