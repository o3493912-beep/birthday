import { test, expect } from "@playwright/test";
import { returning, mockRows, example } from "./legacy.mjs";
test.use({
  channel: process.env.CI ? undefined : "msedge",
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
const base = process.env.GAME_URL || "http://127.0.0.1:5192/birthday/";
const key = "my-little-world:1";
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const tap = (p, k) =>
  p
    .locator('[data-do="' + k + '"]:visible')
    .first()
    .tap({ timeout: 15000 });
async function start(page, patch = {}) {
  page.on("pageerror", (e) => console.error(e.message));
  await returning({ page });
  await page.addInitScript(
    ({ k, patch }) => {
      if (!sessionStorage.old) {
        localStorage.setItem(k, JSON.stringify({ version: 2, ...patch }));
        sessionStorage.old = "1";
      }
    },
    { k: key, patch },
  );
  await page.goto(base);
  await page.waitForSelector("#player", { state: "attached" });
}
test.setTimeout(100000);
test("village story, old progress, basket and race", async ({ page: p }) => {
  await start(p, {
    place: "garden",
    money: 120,
    hunger: 80,
    done: { mail: 1, harvest: 1, produce: 1, drinks: 2, desserts: 1 },
    bag: { Wool: 1, Bouquet: 1, Strawberry: 1, Egg: 1 },
  });
  await p.screenshot({ path: "v-hud.png" });
  await tap(p, "map");
  await p.waitForTimeout(450);
  await p.screenshot({ path: "v-map.png" });
  await tap(p, "travel:square");
  await p.waitForTimeout(950);
  await p.screenshot({ path: "v-square.png" });
  const claim = async (i) => {
    await tap(p, "tale:book");
    await tap(p, "tale:claim:" + i);
  };
  for (let i = 0; i < 5; i++) await claim(i);
  await tap(p, "local");
  await tap(p, "go:beacon");
  await tap(p, "tale:weave");
  await tap(p, "close");
  await claim(5);
  await tap(p, "local");
  await tap(p, "go:parcel");
  await tap(p, "tale:send:0");
  await expect(p.locator('[data-do="tale:send:0"]')).toBeDisabled();
  await tap(p, "close");
  await claim(6);
  await p.reload();
  await p.waitForSelector("#player");
  expect((await read(p)).done.lanterns).toBe(7);
  await tap(p, "local");
  await tap(p, "go:beacon");
  await tap(p, "tale:race");
  for (let i = 1; i <= 6; i++) {
    await expect(p.locator("#chase")).toContainText(i + "/6", {
      timeout: 8000,
    });
    await tap(p, "chase");
  }
  await expect(p.locator("#chase")).toHaveCount(0, { timeout: 8000 });
  await claim(7);
  expect((await read(p)).done.lanterns).toBe(8);
  expect((await read(p)).crystals).toBe(5);
});
for (const sweet of [false, true])
  test(
    "signature " + (sweet ? "icing" : "pouring") + " and returning customer",
    async ({ page: p }) => {
      await start(p, {
        place: sweet ? "dessert" : "cafe",
        unlocked: { dessert: true, cafe: true },
        money: 50,
        bag: { "Honey cake": 1, Cookies: 1 },
        business: { friend0: 2 },
        x: 0,
        z: 1.92,
      });
      await tap(p, "order:0");
      if (!sweet) for (const i of [0, 1, 0]) await tap(p, "biz:step" + i);
      await tap(p, "biz:signature");
      await p.waitForTimeout(450);
      await p.screenshot({ path: sweet ? "v-icing.png" : "v-pour.png" });
      for (let i = 0; i < 3; i++)
        await p.locator(sweet ? ".icing .guide" : ".skill .action").tap();
      await expect(p.locator(".finishScore")).toBeVisible();
      await tap(p, sweet ? "biz:pack" : "biz:combo");
      const saved = await read(p);
      expect(saved.money).toBe(50);
      expect(
        saved.business[sweet ? "pastrySignature0" : "coffeeSignature0"],
      ).toBeGreaterThanOrEqual(sweet ? 12 : 3);
      await tap(p, "order:0");
      await expect
        .poll(async () => (await read(p)).business.friend0, { timeout: 15000 })
        .toBe(3);
      const data = await read(p);
      expect(data.crystals).toBe(1);
      expect(data.money).toBeGreaterThan(90);
      expect(data.bag[sweet ? "Honey cake" : "Cookies"]).toBe(0);
      await tap(p, "rewards");
      await expect(p.locator(".vault")).toContainText(String(data.money));
    },
  );
test("projects, gift and passive supplies persist", async ({ page: p }) => {
  await start(p, {
    place: "square",
    time: 962,
    day: 1,
    x: 0,
    z: 2,
    money: 300,
    crystals: 6,
    bag: {
      Egg: 1,
      Carrot: 1,
      Wool: 1,
      Shell: 1,
      "Honey cake": 1,
      Tulip: 1,
      Sunflower: 1,
      Rose: 1,
      Strawberry: 2,
    },
    done: { lanterns: 8, garland: 1 },
    business: { friend1: 2 },
  });
  await tap(p, "local");
  await tap(p, "pal:1");
  await tap(p, "pal:1:gift");
  await tap(p, "local");
  await tap(p, "pal:1");
  await expect(p.locator('[data-do="pal:1:gift"]')).toBeDisabled();
  await tap(p, "close");
  for (const id of ["mill", "hive", "stage"]) {
    await tap(p, "local");
    await tap(p, "build");
    await tap(p, "build:" + id);
    await tap(p, "build:" + id + ":yes");
  }
  await p.reload();
  await p.waitForSelector("#player");
  await p.waitForTimeout(850);
  await p.screenshot({ path: "v-fest.png" });
  const d = await read(p);
  expect(d.money).toBe(85);
  expect(d.crystals).toBe(1);
  expect(d.garden).toMatchObject({ mill: 1, stage: 1, hive: 1 });
  expect(d.bag.Strawberry).toBe(1);
  await tap(p, "map");
  await tap(p, "travel:home");
  await tap(p, "local");
  await tap(p, "go:bed");
  await tap(p, "sleep");
  await expect
    .poll(async () => (await read(p)).day, { timeout: 23000 })
    .toBe(2);
  expect((await read(p)).bag).toMatchObject({ Honey: 1, Flour: 1 });
});
test("small phone ledger, atlas bounds and first lantern", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 640 });
  await start(p, {});
  await tap(p, "tale:book");
  await tap(p, "tale:next");
  await p.waitForSelector(".letter", { timeout: 15000 });
  await tap(p, "close");
  await tap(p, "tale:book");
  await tap(p, "tale:claim:0");
  expect((await read(p)).money).toBe(43);
  await tap(p, "map");
  await p.waitForTimeout(400);
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [430, 930],
  ]) {
    await p.setViewportSize({ width, height });
    expect(
      await p.locator(".island").evaluate((el) => {
        const a = el.getBoundingClientRect(),
          boxes = Array.from(el.querySelectorAll("button"), (b) =>
            b.getBoundingClientRect(),
          );
        return boxes.every(
          (b, i) =>
            b.bottom <= a.bottom + 1 &&
            b.left >= a.left - 1 &&
            b.right <= a.right + 1 &&
            !boxes.some(
              (c, j) =>
                i !== j &&
                c.left < b.right &&
                c.right > b.left &&
                c.top < b.bottom &&
                c.bottom > b.top,
            ),
        );
      }),
    ).toBe(true);
  }
});
