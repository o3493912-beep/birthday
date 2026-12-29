import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
import { checkPages, policy, visitsURL } from "./pages-guard.mjs";

const sheets = visitsURL(process.env.VITE_VISITS_URL);
const access = (await readFile("src/access.ts", "utf8")).match(
  /https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/,
)?.[0];
if (!access || access === sheets)
  throw Error("Expected a distinct game access URL.");
await build({
  envDir: false,
  build: { outDir: "dist" },
  define: {
    "import.meta.env.VITE_MONITOR_URL": JSON.stringify(""),
    "import.meta.env.VITE_VISITS_URL": JSON.stringify(sheets),
  },
});
const entry = "dist/index.html";
await writeFile(entry, policy(await readFile(entry, "utf8"), access, sheets));
await checkPages("dist", sheets);
console.log("Verified the Google visits build under /birthday/.");
