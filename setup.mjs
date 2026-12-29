import { randomBytes, scryptSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { TOTP, Secret } from "otpauth";
import { dir } from "./db.mjs";
export function credentials(name, role, password, secret) {
  const salt = randomBytes(16).toString("hex");
  return {
    name,
    role,
    salt,
    hash: scryptSync(password, salt, 64, {
      N: 65536,
      maxmem: 128 * 1024 * 1024,
    }).toString("hex"),
    secret,
  };
}
if (import.meta.main) {
  if (!process.stdout.isTTY)
    throw Error("Run setup in your own private terminal.");
  const name = process.argv[2] || "owner";
  if (!/^[a-zA-Z0-9_-]{2,32}$/.test(name)) throw Error("Invalid account name");
  const role = process.argv[3] || "owner";
  if (!["viewer", "owner"].includes(role)) throw Error("Use owner or viewer");
  const password = randomBytes(21).toString("base64url");
  const token = new TOTP({
    issuer: "My Little World",
    label: name,
    secret: new Secret({ size: 20 }),
  });
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await writeFile(
    join(dir, name + ".json"),
    JSON.stringify(credentials(name, role, password, token.secret.base32)),
    { mode: 0o600, flag: "wx" },
  );
  console.log(
    "Private setup. Save this password and add the key to your authenticator now. Do not share either.\nAccount:",
    name,
    "\nPassword:",
    password,
    "\nTOTP key:",
    token.secret.base32,
  );
}
