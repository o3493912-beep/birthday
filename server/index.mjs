import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes, timingSafeEqual, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { TOTP, Secret } from "otpauth";
import { database, dir } from "./db.mjs";
import { productionConfig } from "./production.mjs";
import { recentVisits } from "./monitor.mjs";
import { check, command, report, ingest, digest, expire } from "./monitor.mjs";
const production = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 5194);
const config = production ? productionConfig(process.env) : null;
const defaultOrigin =
  config?.origin || process.env.ADMIN_ORIGIN || "http://127.0.0.1:" + port;
const defaultAllowed =
  config?.allowed ??
  (
    process.env.GAME_ORIGINS || "http://127.0.0.1:5191,http://127.0.0.1:5192"
  ).split(",");
const assets = {
  "/": ["admin/index.html", "text/html; charset=utf-8"],
  "/app.js": ["admin/app.js", "text/javascript; charset=utf-8"],
  "/admin.css": ["admin/admin.css", "text/css; charset=utf-8"],
  "/font.woff2": [
    "node_modules/@fontsource/tajawal/files/tajawal-arabic-700-normal.woff2",
    "font/woff2",
  ],
};
const namePattern = /^[a-zA-Z0-9_-]{2,32}$/;
async function account(name) {
  if (!namePattern.test(name)) return;
  if (config) return config.accounts.get(name);
  try {
    const a = JSON.parse(await readFile(join(dir, name + ".json"), "utf8"));
    if (a.name === name && ["viewer", "owner"].includes(a.role)) return a;
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
async function body(req) {
  check(req.headers["content-type"] === "application/json", 415);
  let size = 0;
  const pieces = [];
  for await (const chunk of req) {
    size += chunk.length;
    check(size <= 180000, 413);
    pieces.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(pieces).toString());
    if (data && typeof data === "object") return data;
  } catch {}
  check(false);
}
export function serve(
  db,
  { logTracking = false, server = createServer(), wifi = null } = {},
) {
  if (wifi && production) throw Error("Wi-Fi mode is local only.");
  const origin = wifi?.admin ?? defaultOrigin;
  const allowed = wifi ? [wifi.game] : defaultAllowed;
  const secure = production || !!wifi;
  const sessionDigest = (raw) => digest(secure ? origin + ":" + raw : raw);
  const cookieName = secure ? "__Host-mlw" : "mlw";
  const cookie = (value, ttl) =>
    cookieName +
    "=" +
    value +
    "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
    ttl +
    (secure ? "; Secure" : "");
  const rates = new Map();
  let activeLogins = 0;
  function limit(key, max) {
    const n = Date.now(),
      entry = rates.get(key) || { end: n + 60000, hits: 0 };
    if (n >= entry.end) {
      entry.end = n + 60000;
      entry.hits = 0;
    }
    rates.set(key, entry);
    check(++entry.hits <= max, 429);
  }
  const sweep = setInterval(() => {
    for (const [key, value] of rates)
      if (value.end < Date.now()) rates.delete(key);
    if (!wifi)
      expire(db).catch((e) => console.error("session cleanup", e.code));
  }, 10000);
  // A failed listen must not keep the process alive after the DB closes.
  sweep.unref();
  server.on("request", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (production)
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", "application/json");
    const send = (data) => res.end(JSON.stringify(data));
    try {
      const { pathname: path, searchParams } = new URL(req.url, origin);
      const ip = req.socket.remoteAddress;
      check(req.headers.host === new URL(origin).host, 403);
      if (path === "/healthz" && req.method === "GET") {
        await db.query("select 1 from mlw.sessions limit 0");
        return send({ ok: true });
      }
      if (path === "/track") {
        if (logTracking && req.method === "POST") {
          res.once("finish", () => {
            if (res.statusCode >= 400)
              console.error(
                "Game sync failed (HTTP %d). Check game origin, session and database connection.",
                res.statusCode,
              );
          });
        }
        const source = req.headers.origin;
        check(allowed.includes(source), 403);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Origin", source);
        res.setHeader("Access-Control-Allow-Methods", "POST");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "content-type, authorization",
        );
        if (req.method === "OPTIONS") {
          res.writeHead(204);
          return res.end();
        }
        check(req.method === "POST", 405);
        limit("ip" + ip, 1200);
        const token = req.headers.authorization?.match(
          /^Bearer ([a-f0-9]{64})$/,
        )?.[1];
        check(token, 401);
        limit(digest(token), 120);
        const packet = await body(req);
        const result = await ingest(db, token, packet);
        if (
          logTracking &&
          result.installation &&
          (packet.seq === 1 || packet.events.length || packet.end)
        )
          console.log(
            "Game sync accepted. Events received:",
            packet.events.length,
          );
        return send(result);
      }
      if (Object.hasOwn(assets, path) && req.method === "GET") {
        const [file, type] = assets[path];
        const data = await readFile(new URL("../" + file, import.meta.url));
        res.setHeader("Content-Type", type);
        return res.end(data);
      }
      const mini = ["/me/login", "/me/visits", "/me/logout"].includes(path);
      if (mini) {
        const source = req.headers.origin;
        check(allowed.includes(source), 403);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Origin", source);
        res.setHeader("Access-Control-Allow-Methods", "GET, POST");
        res.setHeader(
          "Access-Control-Allow-Headers",
          "content-type, authorization, x-mlw-admin",
        );
        if (req.method === "OPTIONS") {
          res.writeHead(204);
          return res.end();
        }
      } else {
        check(!req.headers.origin || req.headers.origin === origin, 403);
        if (req.method === "POST") check(req.headers.origin === origin, 403);
      }
      check(req.headers["x-mlw-admin"] === "1", 403);
      // A short-lived visit reader can never authenticate a full dashboard request.
      const keyFor = mini
        ? (raw) =>
            digest("visits:" + origin + ":" + req.headers.origin + ":" + raw)
        : sessionDigest;
      if (
        (path === "/login" || path === "/me/login") &&
        req.method === "POST"
      ) {
        limit("login" + ip, 8);
        limit("all-logins", 30);
        const { name, password, code } = await body(req);
        check(
          typeof name === "string" &&
            namePattern.test(name) &&
            typeof password === "string" &&
            password.length < 256 &&
            /^\d{6}$/.test(code),
          401,
        );
        const a = await account(name);
        check(activeLogins < 2, 429);
        activeLogins++;
        const hash = await promisify(scrypt)(
          password,
          a?.salt || "unknown",
          64,
          { N: 65536, maxmem: 128 * 1024 * 1024 },
        ).finally(() => {
          activeLogins--;
        });
        const otp = new TOTP({
          secret: Secret.fromBase32(
            a?.secret || "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
          ),
        });
        const now = Date.now(),
          delta = otp.validate({
            token: String(code),
            window: 1,
            timestamp: now,
          });
        check(
          a &&
            timingSafeEqual(hash, Buffer.from(a.hash, "hex")) &&
            delta !== null,
          401,
        );
        const raw = randomBytes(32).toString("hex");
        await db.transaction(async (tx) => {
          const result = await tx.query(
            `insert into mlw.mfa_steps(actor,step) values($1,$2)
 on conflict(actor) do update set step=excluded.step where mlw.mfa_steps.step<excluded.step returning step`,
            [name, Math.floor(now / 30000) + delta],
          );
          check(result.rows.length, 401);
          await tx.query(
            "insert into mlw.admin_sessions(digest,actor,expires) values($1,$2,now()+$3::interval)",
            [keyFor(raw), name, mini ? "15 minutes" : "8 hours"],
          );
          await tx.query(
            "insert into mlw.audit(actor,action) values($1,'login')",
            [name],
          );
        });
        if (mini) return send({ token: raw });
        res.setHeader("Set-Cookie", cookie(raw, 28800));
        return send({ ok: true });
      }
      const raw = mini
        ? req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
        : (req.headers.cookie || "")
            .split("; ")
            .find((c) => c.startsWith(cookieName + "="))
            ?.split("=")[1];
      check(raw && /^[a-f0-9]{64}$/.test(raw), 401);
      const hash = keyFor(raw);
      const [session] = (
        await db.query(
          "select actor from mlw.admin_sessions where digest=$1 and expires>now() and touched>now()-interval '30 minutes'",
          [hash],
        )
      ).rows;
      check(session, 401);
      const a = await account(session.actor);
      check(a, 401);
      if (mini) {
        if (path === "/me/logout" && req.method === "POST") {
          await db.query("delete from mlw.admin_sessions where digest=$1", [
            hash,
          ]);
          return send({ ok: true });
        }
        check(path === "/me/visits" && req.method === "GET", 405);
        return send(await recentVisits(db));
      }
      if (req.headers["x-interaction"] === "1")
        await db.query(
          "update mlw.admin_sessions set touched=now() where digest=$1",
          [hash],
        );
      if (path === "/logout" && req.method === "POST") {
        await db.query("delete from mlw.admin_sessions where digest=$1", [
          hash,
        ]);
        res.setHeader("Set-Cookie", cookie("", 0));
        return send({ ok: true });
      }
      if (path === "/report" && req.method === "GET") {
        await expire(db);
        return send({
          actor: a.name,
          role: a.role,
          ...(await report(db, searchParams)),
        });
      }
      if (path === "/command" && req.method === "POST") {
        check(a.role === "owner", 403);
        limit("op" + a.name, 30);
        return send(await command(db, a.name, await body(req)));
      }
      check(false, 404);
    } catch (e) {
      if (!e.status) console.error("request failed", e.code || e.name);
      res.statusCode = e.status || 500;
      send({ error: res.statusCode });
    }
  });
  server.on("close", () => clearInterval(sweep));
  return server;
}
async function main() {
  const db = production
    ? await (await import("./cloud.mjs")).openCloud()
    : await database();
  await expire(db);
  const server = serve(db);
  server.listen(port, production ? "0.0.0.0" : "127.0.0.1", () =>
    console.log("Admin", defaultOrigin),
  );
  const stop = () =>
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
if (import.meta.main)
  main().catch((error) => {
    console.error(
      "Dashboard startup failed. Check restricted database access and TLS.",
      /^[A-Z0-9_]{3,35}$/.test(error.code) ? error.code : "",
    );
    process.exitCode = 1;
  });
