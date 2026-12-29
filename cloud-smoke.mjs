// Explicit opt-in only. Never run against Supabase as part of the local suite.
// All HTTP handlers use a single uncommitted transaction. Throw to roll it back.
import { randomBytes } from "node:crypto";
import { mkdtemp, mkdir, writeFile, unlink } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { TOTP, Secret } from "otpauth";
import { returning } from "../tests/legacy.mjs";
import { startPair } from "./pair.mjs";

async function run() {
  if (process.argv[2] !== "--rollback")
    throw Error("Explicit rollback test flag required");
  await mkdir("test-results-console", { recursive: true });
  const dir = (process.env.MLW_DATA = await mkdtemp(
    resolve("test-results-console", "cloud-"),
  ));
  const { credentials } = await import("./setup.mjs");
  const { openCloud } = await import("./cloud.mjs");
  const name = "qa_" + randomBytes(8).toString("hex");
  const password = randomBytes(30).toString("hex");
  const token = new TOTP({ secret: new Secret({ size: 20 }) });
  const file = resolve(dir, name + ".json");
  const db = await openCloud();
  const rollback = new Error("Intentional rollback");
  let registered;
  try {
    await writeFile(
      file,
      JSON.stringify(
        credentials(name, "viewer", password, token.secret.base32),
      ),
      { flag: "wx", mode: 0o600 },
    );
    await db
      .transaction(async (tx) => {
        await tx.query("set local lock_timeout = '2s'");
        await tx.query("set local statement_timeout = '12s'");
        // Serialize queries on the one real PostgreSQL connection. No HTTP
        // handler can commit this transaction, including the session cleanup.
        let chain = Promise.resolve();
        const serial = (fn) => {
          const task = chain.then(fn);
          chain = task.catch(() => {});
          return task;
        };
        const wrapper = {
          query: (...args) => serial(() => tx.query(...args)),
          transaction: (fn) => serial(() => fn(tx)),
          close: () => chain,
        };
        const pair = await startPair({
          cloud: true,
          adminPort: 5284,
          gamePort: 5281,
          connect: async () => wrapper,
        });
        let browser;
        try {
          browser = await chromium.launch({
            channel: "msedge",
            args: ["--enable-unsafe-swiftshader"],
          });
          const mobile = {
            viewport: { width: 412, height: 915 },
            isMobile: true,
            hasTouch: true,
          };
          const admin = await browser.newPage(mobile);
          await admin.goto(pair.admin);
          await admin.fill("[name=name]", name);
          await admin.fill("[name=password]", password);
          await admin.fill("[name=code]", token.generate());
          await admin.tap("#login button");
          await admin.locator("#console").waitFor({ timeout: 15000 });
          const page = await browser.newPage(mobile);
          await returning({ page });
          const track = page.waitForResponse(
            (r) =>
              r.url() === pair.admin + "/track" &&
              r.request().method() === "POST",
          );
          await page.goto(pair.game);
          await page.waitForSelector("#player");
          const response = await track;
          if (response.status() !== 200)
            throw Error("Registration HTTP " + response.status());
          registered = (await response.json()).installation;
          if (!registered) throw Error("No installation");
          await admin.tap('[data-view="players"]');
          await admin
            .locator('#content [data-id="' + registered + '"]')
            .first()
            .tap({ timeout: 18000 });
          await admin.tap('nav [data-view="events"]');
          await admin.selectOption("#category", "purchases");
          await page.tap('[data-do="shop"]');
          await page.tap('[data-do="buy:Milk"]');
          await page.tap('[data-do="close"]');
          await expect(admin.locator("#content")).toContainText("حليب", {
            timeout: 20000,
          });
          const result = await wrapper.query(
            "select 1 from mlw.events e join mlw.sessions s on e.session=s.id where e.installation=$1 and e.kind='buy:Milk' and s.device is not null",
            [registered],
          );
          if (result.rowCount !== 1)
            throw Error("Missing or duplicate purchase");
          console.log(
            "Verified mobile game, registration, device, Supabase purchase and live Arabic dashboard.",
          );
          await admin.tap("#logout");
          await admin.locator("#gate").waitFor();
        } finally {
          await browser?.close();
          await pair.stop();
        }
        throw rollback;
      })
      .catch((error) => {
        if (error !== rollback) throw error;
      });
    const after = await db.query(
      "select 1 from mlw.installations where id=$1 union all select 1 from mlw.audit where actor=$2",
      [registered, name],
    );
    if (after.rowCount !== 0) throw Error("Rollback verification failed");
    console.log(
      "Rollback confirmed. No test installation or admin login persisted.",
    );
  } finally {
    await db.close();
    await unlink(file).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
  }
}
run().catch((error) => {
  console.error(
    "Cloud smoke test failed:",
    error.code || error.name,
    error.stack?.split("\n").find((line) => line.includes("cloud-smoke.mjs")),
  );
  process.exitCode = 1;
});
