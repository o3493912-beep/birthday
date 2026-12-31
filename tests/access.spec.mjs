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
  channel: process.env.CI ? undefined : "msedge",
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
      const gameRequests = [];
      await mockRows(page);
      page.on("request", (r) => {
        if (/\/assets\/game-.*\.js$/.test(r.url())) gameRequests.push(r.url());
        if (r.url() === endpoint) calls.push([r.method(), r.postData()]);
      });
      await page.goto(url);
      expect(await page.evaluate(() => localStorage.length)).toBe(0);
      await expect(page.locator("#pw")).toBeVisible();
      await expect(page.locator("#rem")).toBeChecked();
      await page.waitForLoadState("networkidle");
      await expect(page.locator("canvas")).toHaveCount(0);
      await expect(page.locator("#player")).toHaveCount(0);
      expect(gameRequests).toEqual([]);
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
      await page.tap("#whatsNew button");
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
test("manual access requires a verified record even after retry", async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.abort());
  await page.goto(base);
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.fill("#pw", example);
  async function denied() {
    await page.tap("#unlockBtn");
    await expect(page.locator("#unlockBtn")).toBeEnabled();
    await expect(page.locator("#load-note")).toHaveText(/تعذّر|غير صحيحة/);
    await expect(page.locator("canvas, #player")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  }
  await denied();
  await page.route(endpoint, (route) =>
    route.fulfill({
      body: "<html>Unavailable</html>",
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  await denied();
  for (const [data, status] of [
    [[], 503],
    [[], 200],
    [{ error: "missing" }, 200],
    [null, 200],
    [[null, {}, { c: " " }, { c: 32 }], 200],
    [[{ c: "invalid" }], 200],
    [
      [
        encrypted({ type: {}, text: "test" }),
        encrypted({ type: "post", text: 3 }),
      ],
      200,
    ],
  ]) {
    await mockRows(page, data, status);
    await denied();
  }
  await mockRows(page);
  await page.tap("#unlockBtn");
  await expect(page.locator("#player")).toBeVisible();
});

for (const key of ["sk_pw", "pw"]) {
  test(
    key + " must be verified again after endpoint failure or empty rows",
    async ({ page }) => {
      await page.addInitScript(
        ({ key, pass }) => {
          if (sessionStorage.initialized) return;
          sessionStorage.initialized = "yes";
          localStorage.setItem(
            key,
            key === "sk_pw" ? JSON.stringify(pass) : pass,
          );
        },
        { key, pass: example },
      );
      await mockRows(page, []);
      await page.goto(base);
      await expect(page.locator("#pw")).toBeVisible();
      await expect(page.locator("canvas, #player")).toHaveCount(0);
      await mockRows(page, [], 500);
      await page.reload();
      await expect(page.locator("#pw")).toBeVisible();
      await expect(page.locator("canvas, #player")).toHaveCount(0);
      await mockRows(page);
      await page.reload();
      await expect(page.locator("#player")).toBeVisible();
    },
  );
}
test("a stale sk_pw does not hide a valid pw", async ({ page }) => {
  await page.addInitScript((pass) => {
    localStorage.setItem("sk_pw", JSON.stringify("expired"));
    localStorage.setItem("pw", pass);
  }, example);
  await mockRows(page);
  await page.goto(base);
  await expect(page.locator("#player")).toBeVisible();
});

test("pending and timed-out verification never starts the game", async ({
  page,
}) => {
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(endpoint, async (route) => {
    await pending;
    await route.abort();
  });
  try {
    await page.goto(base);
    await page.fill("#pw", example);
    await page.tap("#unlockBtn");
    await expect(page.locator("#unlockBtn")).toBeDisabled();
    await expect(page.locator("#player, canvas")).toHaveCount(0);
    await expect(page.locator("#unlockBtn")).toBeEnabled({ timeout: 20000 });
    await expect(page.locator("#load-note")).toContainText("تعذّر");
    await expect(page.locator("#player, canvas")).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
  } finally {
    release();
  }
});
