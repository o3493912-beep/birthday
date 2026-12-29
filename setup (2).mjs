import {
  randomBytes,
  pbkdf2Sync,
  createCipheriv,
  createHash,
  timingSafeEqual,
  scryptSync,
} from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { Secret, TOTP } from "otpauth";
import { ask } from "../server/cloud.mjs";

export function configure(a, password, code, game) {
  const secret = Secret.fromBase32(a.secret);
  if (
    a.name !== "owner" ||
    a.role !== "owner" ||
    !game ||
    password === game ||
    new TOTP({ secret }).validate({ token: code, window: 1 }) === null ||
    !timingSafeEqual(
      Buffer.from(a.hash, "hex"),
      scryptSync(password, a.salt, 64, { N: 65536, maxmem: 128 * 1024 * 1024 }),
    )
  )
    throw Error("Verification failed");
  const writer = pbkdf2Sync(game, "mlw-visits-writer-v1", 300000, 64, "sha256");
  const reader = pbkdf2Sync(
    password,
    "mlw-visits-reader-v1",
    600000,
    64,
    "sha256",
  );
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", reader.subarray(0, 32), iv);
  const wrapped = Buffer.concat([
    iv,
    cipher.update(writer.subarray(0, 32)),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  return {
    wrapped: wrapped.toString("base64"),
    writeKey: writer.subarray(32).toString("base64"),
    verifier: createHash("sha256")
      .update(reader.subarray(32).toString("hex"))
      .digest("hex"),
    otp: Buffer.from(secret.bytes).toString("base64"),
    sessionKey: randomBytes(32).toString("hex"),
  };
}
async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error();
  const folder = join(homedir(), ".mlw-console");
  const a = JSON.parse(await readFile(join(folder, "owner.json"), "utf8"));
  const prompt = async (label) => {
    const value = await ask(label, true);
    process.stdout.write("\n");
    return value;
  };
  const password = await prompt("Existing owner password: ");
  const game = await prompt("Existing game access code (exact): ");
  if (!game || game !== (await prompt("Repeat game access code: ")))
    throw Error();
  const config = configure(
    a,
    password,
    await prompt("Current Authenticator code: "),
    game,
  );
  const path = join(folder, "visits-private-" + Date.now() + ".json");
  await writeFile(path, JSON.stringify(config), { flag: "wx", mode: 0o600 });
  console.log("Private VISITS_CONFIG file (never upload or share):", path);
}
if (import.meta.main)
  main().catch(() => {
    console.error(
      "Setup failed. Check local account, distinct passwords, code and terminal.",
    );
    process.exitCode = 1;
  });
