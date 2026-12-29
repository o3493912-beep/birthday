import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { lstat, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { isatty } from "node:tty";
import { Secret, TOTP } from "otpauth";
import { ask } from "./cloud.mjs";
import { credentials } from "./setup.mjs";

function ensure(condition, message) {
  if (!condition) throw Object.assign(new Error(message), { safe: true });
}

async function readOwner(folder) {
  const file = join(folder, "owner.json");
  const stat = await lstat(file);
  ensure(
    (await lstat(folder)).isDirectory() && stat.isFile() && stat.nlink === 1,
    "Expected a regular local owner file, without links.",
  );
  const original = await readFile(file, "utf8");
  const a = JSON.parse(original);
  ensure(
    a.name === "owner" &&
      a.role === "owner" &&
      /^[a-f0-9]{32}$/.test(a.salt) &&
      /^[a-f0-9]{128}$/.test(a.hash) &&
      /^[A-Z2-7]{32}$/.test(a.secret),
    "Unexpected owner account format.",
  );
  return { file, original, a };
}

// Folder and input are injected for isolated tests only. No account selector.
export async function resetOwner(folder, input) {
  const { file, original, a } = await readOwner(folder);
  const otp = new TOTP({ secret: Secret.fromBase32(a.secret) });
  const code = await input("Current 6-digit Authenticator code: ");
  ensure(
    /^\d{6}$/.test(code) && otp.validate({ token: code, window: 1 }) !== null,
    "Invalid Authenticator code. Try a fresh code.",
  );
  const password = await input("New owner password (16-128 characters): ");
  ensure(
    password.length >= 16 &&
      password.length <= 128 &&
      password.trim().length >= 16 &&
      !/[\x00-\x1f\x7f]/.test(password),
    "Choose a password with 16-128 characters.",
  );
  ensure(
    password === (await input("Confirm the new password: ")),
    "Passwords did not match.",
  );
  const { hash, salt } = credentials(a.name, a.role, password, a.secret);
  const updated = { ...a, hash, salt };
  const temp = join(folder, ".owner-" + randomUUID() + ".tmp");
  let staged = false;
  try {
    await writeFile(temp, JSON.stringify(updated), {
      mode: 0o600,
      flag: "wx",
      flush: true,
    });
    staged = true;
    const saved = JSON.parse(await readFile(temp, "utf8"));
    ensure(
      JSON.stringify(saved) === JSON.stringify(updated) &&
        timingSafeEqual(
          Buffer.from(saved.hash, "hex"),
          scryptSync(password, saved.salt, 64, {
            N: 65536,
            maxmem: 128 * 1024 * 1024,
          }),
        ),
      "Could not verify the new password record.",
    );
    ensure(
      (await readOwner(folder)).original === original,
      "Account changed during reset. Try again.",
    );
    await rename(temp, file);
    staged = false;
  } finally {
    if (staged) await unlink(temp);
  }
}

async function main() {
  const folder = join(homedir(), ".mlw-console");
  ensure(
    !process.env.MLW_DATA || resolve(process.env.MLW_DATA) === folder,
    "Custom MLW_DATA detected. Use the default local owner directory.",
  );
  ensure(
    process.env.NODE_ENV !== "production" && !process.env.MLW_ADMIN_ACCOUNTS,
    "Use a local terminal without production account settings.",
  );
  if (process.argv.length === 3 && process.argv[2] === "--check") {
    await readOwner(folder);
    console.log("Local owner record validated. No changes made.");
    return;
  }
  ensure(
    process.argv.length === 2 && isatty(0) && isatty(1),
    "Run npm.cmd run admin:reset-owner in a private terminal without arguments.",
  );
  console.log(
    "Local owner only. Input is hidden. Ctrl+C cancels before confirmation.",
  );
  await resetOwner(folder, async (prompt) => {
    try {
      return await ask(prompt, true);
    } finally {
      process.stdout.write("\n");
    }
  });
  console.log(
    "Owner password updated. Keep your existing Authenticator entry.",
  );
}
if (import.meta.main)
  main().catch((error) => {
    console.error(
      error.safe
        ? error.message
        : "Reset failed. Check the local owner file and permissions.",
    );
    process.exitCode = 1;
  });
