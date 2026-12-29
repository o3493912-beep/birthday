import { isIP } from "node:net";
import { Secret } from "otpauth";

export function httpsOrigin(value) {
  let url;
  try {
    url = new URL(value);
  } catch {}
  if (
    !url ||
    value !== url.origin ||
    url.protocol !== "https:" ||
    !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(url.hostname) ||
    url.hostname.endsWith(".localhost") ||
    isIP(url.hostname)
  )
    throw Error(
      "Expected an exact public HTTPS origin without a path, credentials or trailing slash.",
    );
  return value;
}

export function productionConfig(env) {
  const origin = httpsOrigin(env.ADMIN_ORIGIN || env.RENDER_EXTERNAL_URL);
  const allowed = (env.GAME_ORIGINS || "").split(",").map(httpsOrigin);
  if (allowed.includes(origin))
    throw Error("Separate dashboard and game origins required.");
  if (
    !env.DATABASE_URL ||
    env.MIGRATION_DATABASE_URL ||
    env.NODE_TLS_REJECT_UNAUTHORIZED === "0"
  )
    throw Error(
      "Set the restricted DATABASE_URL only and retain TLS verification.",
    );
  const accounts = new Map();
  try {
    const raw = JSON.parse(env.MLW_ADMIN_ACCOUNTS);
    for (const a of Array.isArray(raw) ? raw : [raw]) {
      if (
        !a ||
        typeof a.name !== "string" ||
        !/^[a-zA-Z0-9_-]{2,32}$/.test(a.name) ||
        accounts.has(a.name) ||
        !["viewer", "owner"].includes(a.role) ||
        !/^[a-f0-9]{32}$/.test(a.salt) ||
        !/^[a-f0-9]{128}$/.test(a.hash) ||
        !/^[A-Z2-7]{32}$/.test(a.secret) ||
        Secret.fromBase32(a.secret).bytes.length !== 20 ||
        Object.keys(a).length !== 5
      )
        throw Error();
      accounts.set(a.name, a);
    }
    if (![...accounts.values()].some((a) => a.role === "owner")) throw Error();
  } catch {
    throw Error(
      "MLW_ADMIN_ACCOUNTS requires valid private account JSON with an owner.",
    );
  }
  return { origin, allowed, accounts };
}
