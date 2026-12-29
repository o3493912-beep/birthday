import { build } from "vite";
import { createServer } from "node:http";
import { createServer as createHttpsServer } from "node:https";
import { address, checkNetwork, sameWifi, wifiTls } from "./wifi.mjs";
import { once } from "node:events";
import { readFile, readdir } from "node:fs/promises";
import { extname } from "node:path";

const host = "127.0.0.1";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};

// Serve only the build output, never the source tree or server credentials.
// Holding the small build in memory keeps concurrent starts and Pages builds separate.
async function bundle(admin) {
  const result = await build({
    envDir: false,
    base: "/birthday/",
    build: { write: false },
    logLevel: "warn",
    define: { "import.meta.env.VITE_MONITOR_URL": JSON.stringify(admin) },
  });
  const files = new Map(
    result.output.map((asset) => [
      "/birthday/" + asset.fileName,
      asset.type === "chunk" ? asset.code : asset.source,
    ]),
  );
  const licenses = new URL("../public/licenses/", import.meta.url);
  for (const name of await readdir(licenses))
    files.set(
      "/birthday/licenses/" + name,
      await readFile(new URL(name, licenses)),
    );
  return files;
}
function failure(message) {
  return Object.assign(new Error(message), { safe: true });
}
async function listen(server, port, bind = host) {
  server.listen(port, bind);
  try {
    await once(server, "listening");
  } catch (error) {
    if (error.code === "EADDRINUSE")
      throw failure(
        "Port " +
          port +
          " is busy. Stop the previous " +
          (port === 5194
            ? "dashboard (admin:cloud or admin:local)"
            : "local server") +
          " with Ctrl+C and retry.",
      );
    throw error;
  }
}
function close(server) {
  if (!server?.listening) return;
  return new Promise((done) => server.close(done));
}

export async function startPair({
  cloud = false,
  adminPort = 5194,
  gamePort = 5191,
  connect,
  wifi = false,
} = {}) {
  if (
    process.env.NODE_ENV === "production" ||
    (!cloud && process.env.DATABASE_URL)
  )
    throw failure(
      "Use a local terminal without NODE_ENV=production. For Supabase run npm.cmd run admin:cloud-local.",
    );
  const admin = "http://" + host + ":" + adminPort,
    game = "http://" + host + ":" + gamePort;
  process.env.ADMIN_ORIGIN = admin;
  process.env.GAME_ORIGINS = game;
  process.env.NODE_ENV = "development";
  const { dir, database } = await import("./db.mjs");
  const accounts = await readdir(dir).catch((e) => {
    if (e.code === "ENOENT") return [];
    throw e;
  });
  if (!accounts.some((name) => name.endsWith(".json")))
    throw failure("Run npm.cmd run admin:setup first in a private terminal.");
  // Tests exercise the real NIC but accept only this PC's own connections.
  const selfOnly = wifi && !!process.env.NODE_TEST_CONTEXT && !!connect;
  if (wifi && !selfOnly) checkNetwork();
  const lan = wifi
    ? {
        admin: "https://" + address + ":" + adminPort,
        game: "https://" + address + ":" + gamePort,
      }
    : null;
  let tls;
  if (wifi) {
    try {
      tls = await wifiTls();
    } catch (e) {
      if (e.safe) throw e;
      throw failure(
        "Run npm.cmd run wifi:setup in this Windows account first.",
      );
    }
  }
  function phoneServer() {
    const srv = createHttpsServer(tls);
    srv.prependListener("connection", (socket) => {
      const remote = socket.remoteAddress;
      if (!sameWifi(remote) || (selfOnly && remote !== address))
        socket.destroy();
    });
    return srv;
  }
  let db, files, phoneFiles, closing;
  const unavailable = (res) => res.writeHead(503).end("Starting local servers");
  const dashboard = createServer();
  const gameHandler = (ip, getFiles) => (req, res) => {
    const files = getFiles();
    if (!files) return unavailable(res);
    if (
      req.headers.host !== ip + ":" + gamePort ||
      !["GET", "HEAD"].includes(req.method)
    )
      return res.writeHead(403).end();
    const path = req.url.split("?")[0];
    if (path === "/" || path === "/birthday")
      return res.writeHead(302, { Location: "/birthday/" }).end();
    const file = path === "/birthday/" ? path + "index.html" : path;
    if (!files.has(file)) return res.writeHead(404).end();
    res.writeHead(200, {
      "Content-Type": mime[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(files.get(file));
  };
  const frontend = createServer(gameHandler(host, () => files));
  const mobileGame = lan ? phoneServer() : null;
  const mobileAdmin = lan ? phoneServer() : null;
  mobileGame?.on(
    "request",
    gameHandler(address, () => phoneFiles),
  );
  function stop() {
    return (closing ??= (async () => {
      await Promise.all([
        close(frontend),
        close(dashboard),
        close(mobileGame),
        close(mobileAdmin),
      ]);
      await db?.close();
    })());
  }
  try {
    const waiting = (_req, res) => unavailable(res);
    dashboard.on("request", waiting);
    await listen(dashboard, adminPort);
    await listen(frontend, gamePort);
    if (lan) {
      mobileAdmin.on("request", waiting);
      await listen(mobileAdmin, adminPort, address);
      await listen(mobileGame, gamePort, address);
    }
    console.log(
      cloud
        ? "Checking Supabase connection and restricted permissions…"
        : "Opening local database…",
    );
    const { serve } = await import("./index.mjs");
    db = await (connect
      ? connect()
      : cloud
        ? (await import("./cloud.mjs")).openCloud()
        : database());
    console.log(
      cloud
        ? "Supabase connected. Building the local game…"
        : "Building the local game…",
    );
    const output = await bundle(admin);
    if (lan) {
      phoneFiles = await bundle(lan.admin);
      mobileAdmin.off("request", waiting);
      serve(db, { logTracking: cloud, server: mobileAdmin, wifi: lan });
    }
    dashboard.off("request", waiting);
    serve(db, { logTracking: cloud, server: dashboard });
    files = output;
    return { stop, admin, game: game + "/birthday/", wifi: lan };
  } catch (error) {
    await stop();
    throw error;
  }
}
