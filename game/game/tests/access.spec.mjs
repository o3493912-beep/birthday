import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import {
  mockRows,
  encrypted,
  example,
  endpoint,
  returning,
} from "./legacy.mjs";

const base = "http://127.0.0.1:5192/birthday/";
test.use({
  channel: "msedge",
  hasTouch: true,
  isMobile: true,
  viewport: { width: 360, height: 740 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
const read = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);

test("invalid literal pw returns to a usable phone form", async ({ page }) => {
  await mockRows(page);
  await page.addInitScript(() => localStorage.setItem("pw", "expired"));
  await page.goto(base);
  await expect(page.locator("#lock")).toBeVisible();
  expect(await read(page, "pw")).toBeNull();
  for (const [width, height] of [
    [320, 568],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator("#unlockBtn").scrollIntoViewIfNeeded();
    await expect(page.locator("#unlockBtn")).toBeInViewport();
    expect(
      await page
        .locator("#loading")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  }
});

for (const url of [base, pathToFileURL("My Little World.html").href]) {
  test(
    "first visit, manual entry, remember and lock " + new URL(url).protocol,
    async ({ page }) => {
      const calls = [];
      await mockRows(page);
      page.on("request", (r) => {
        if (r.url() === endpoint) calls.push([r.method(), r.postData()]);
      });
      await page.goto(url);
      await expect(page.locator("#pw")).toBeVisible();
      await expect(page.locator("#rem")).toBeChecked();
      await expect(page.locator("canvas")).toHaveCount(0);
      expect(calls).toHaveLength(0);
      await page.fill("#pw", "wrong");
      await page.tap("#unlockBtn");
      await expect(page.locator("#load-note")).toContainText("غير صحيحة");
      expect(await read(page, "pw")).toBeNull();
      await page.fill("#pw", example);
      await page.press("#pw", "Enter");
      await expect(page.locator("#player")).toBeVisible();
      expect(await read(page, "pw")).toBe(example);
      await page.reload();
      await expect(page.locator("#player")).toBeVisible();
      expect(calls).toEqual(Array(3).fill(["GET", null]));
      await page.tap("#gear");
      await page.tap('[data-do="lock"]');
      await expect(page.locator("#pw")).toBeVisible();
      expect(await read(page, "pw")).toBeNull();
      expect(await read(page, "my-little-world:1")).toBeTruthy();
      await page.uncheck("#rem");
      await page.fill("#pw", example);
      await page.tap("#unlockBtn");
      await expect(page.locator("#player")).toBeVisible();
      await page.reload();
      await expect(page.locator("#pw")).toBeVisible();
    },
  );
}
test("legacy JSON auto-login and invalidated password", async ({ page }) => {
  await returning({ page });
  await page.goto(base);
  await expect(page.locator("#player")).toBeVisible();
  expect(await read(page, "sk_pw")).toBe(JSON.stringify(example));
  await mockRows(page, [
    encrypted({ type: "post", text: "test" }, "changed"),
    encrypted({ text: "missing type" }),
  ]);
  await page.reload();
  await expect(page.locator("#pw")).toBeVisible();
  expect(await read(page, "sk_pw")).toBeNull();
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("connection error, retry and legacy empty response", async ({ page }) => {
  await mockRows(page, [], 503);
  await page.goto(base);
  await page.fill("#pw", example);
  await page.tap("#unlockBtn");
  await expect(page.locator("#load-note")).toContainText("الاتصال");
  await expect(page.locator("canvas")).toHaveCount(0);
  await mockRows(page, []);
  await page.tap("#unlockBtn");
  await expect(page.locator("#player")).toBeVisible();
});
