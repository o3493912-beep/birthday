// Run after build:pages. Every browser request is intercepted locally.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { randomUUID } from "node:crypto";
import { returning } from "../tests/legacy.mjs";
import { httpsOrigin } from "./production.mjs";

if (process.env.VITE_VISITS_URL) await import("../visits-google/browser.test.mjs");
else test("Pages sends only opted-in game events to the configured public origin", async (t) => {
  const game = "https://o3493912-beep.github.io/birthday/";
  const backend = httpsOrigin(process.env.VITE_MONITOR_URL);
  const browser = await chromium.launch({
    channel: process.env.CI ? undefined : "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const types = {
    ".js": "text/javascript",
    ".html": "text/html",
    ".css": "text/css",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
  };
  for (const choice of ["yes", "no", null]) {
    const page = await browser.newPage({
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    const posts = [],
      unexpected = [];
    const installation = randomUUID();
    await page.route("**/*", async (route) => {
      const req = route.request();
      if (req.url() === backend + "/track") {
        if (req.method() === "POST") posts.push(req.postDataJSON());
        return route.fulfill({
          headers: {
            "Access-Control-Allow-Origin": new URL(game).origin,
            "Access-Control-Allow-Headers": "content-type,authorization",
            "Access-Control-Allow-Methods": "POST",
          },
          json: { installation, pending: [] },
        });
      }
      if (req.url().startsWith(game)) {
        const file = req.url().slice(game.length) || "index.html";
        if (file === "index.html" || /^assets\/[\w.-]+$/.test(file))
          return route.fulfill({
            body: await readFile("dist/" + file),
            contentType: types[extname(file)],
          });
      }
      unexpected.push(new URL(req.url()).origin);
      return route.abort();
    });
    await returning({ page });
    await page.addInitScript((value) => {
      if (value) localStorage.setItem("mlw-monitor-v1", value);
    }, choice);
    await page.goto(game);
    await page.waitForSelector("#player");
    if (choice === "yes")
      await expect.poll(() => posts.length).toBeGreaterThan(0);
    await page.tap('[data-do="shop"]');
    await page.tap('[data-do="buy:Milk"]');
    if (choice === "yes") {
      await expect
        .poll(
          () => posts.some((p) => p.events.some((e) => e.kind === "buy:Milk")),
          { timeout: 10000 },
        )
        .toBe(true);
      assert.ok(!/sk_pw|"pw"|password/.test(JSON.stringify(posts)));
    } else {
      await page.waitForTimeout(2200);
      assert.equal(posts.length, 0);
    }
    assert.deepEqual(unexpected, []);
    await page.close();
  }
});

