import { test, expect } from "@playwright/test";
import { returning, endpoint } from "./legacy.mjs";
test.beforeEach(returning);
import { readdir } from "node:fs/promises";

test.use({
  channel: "msedge",
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});

test("Pages loads the production assets under the repository path", async ({
  page,
}) => {
  const base = process.env.GAME_URL || "http://127.0.0.1:5192/birthday/";
  const errors = [];
  const loaded = new Set();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("requestfailed", (request) => errors.push(request.url()));
  page.on("response", (response) => {
    const url = response.url();
    if (
      response.request().method() === "POST" &&
      url.startsWith("https://script.google.com/macros/s/") &&
      url !== endpoint &&
      response.ok()
    )
      return;
    if ((!url.startsWith(base) && url !== endpoint) || !response.ok())
      errors.push(url);
    loaded.add(url);
  });
  await page.goto(base);
  await expect(page.locator('html[lang="ar"][dir="rtl"] canvas')).toBeVisible();
  await page.locator("#gear").tap();
  await page.evaluate(async () => {
    await document.fonts.load("700 18px Tajawal", "سما Coins");
    await document.fonts.load("800 18px Tajawal", "سما");
    await document.fonts.ready;
  });
  const assets = await readdir("dist/assets");
  await expect
    .poll(() => assets.filter((name) => !loaded.has(base + "assets/" + name)))
    .toEqual([]);
  expect(errors).toEqual([]);
});
