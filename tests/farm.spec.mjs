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
test("winter: midnight celebration follows device time only", async ({
  page: p,
}) => {
  await p.clock.setFixedTime(new Date(2026, 11, 31, 23, 59, 56));
  await start(p, { place: "home", hunger: 70 });
  await expect(p.locator("#newYear")).toContainText("00:00:04");
  await p.clock.setFixedTime(new Date(2027, 0, 1, 0, 0, 0));
  await expect(p.locator("#speech")).toContainText("كل عام وانتي بخير");
  await expect(p.locator(".skyBurst")).toHaveCount(7);
  await p.clock.setFixedTime(new Date(2027, 0, 1, 12));
  await p.reload();
  await expect(p.locator("#speech")).toContainText("سنة سعيدة");
  await p.clock.setFixedTime(new Date(2027, 0, 2, 12));
  await p.reload();
  await p.waitForSelector("#player");
  await expect(p.locator("#speech")).toBeHidden();
  await expect(p.locator("#newYear")).toHaveCount(0);
});
test("update notice lasts three days", async ({ page: p }) => {
  await mockRows(p);
  await p.addInitScript((v) => localStorage.setItem("pw", v), example);
  await p.goto(base);
  await p.tap("#whatsNew button");
  await p.reload();
  await expect(p.locator("#whatsNew")).toBeVisible();
  await p.evaluate(() =>
    localStorage.setItem("mlw-update-farm-v1", String(Date.now() - 259200001)),
  );
  await p.reload();
  await p.waitForSelector("#player");
  await expect(p.locator("#whatsNew")).toHaveCount(0);
});
test("hunger, market, sitting, eating, dishes, stove and wardrobe", async ({
  page: p,
}) => {
  await start(p, {
    place: "home",
    x: 0,
    z: 0,
    hunger: 9,
    time: 780,
    money: 100,
  });
  await expect(p.locator("#speech")).toContainText("أتغدّى");
  await tap(p, "local");
  await tap(p, "go:fridge");
  await expect(p.locator(".catalogue aside button:disabled")).toHaveCount(3, {
    timeout: 13000,
  });
  await tap(p, "pantry:1");
  await tap(p, "pantry:0");
  await tap(p, "foodBuy:meal2");
  await tap(p, "pantry:1");
  await tap(p, "foodBuy:meal5");
  await tap(p, "fridge");
  await p.waitForTimeout(480);
  await p.screenshot({ path: "test-results/lunch.png" });
  await tap(p, "serveMeal:meal5");
  await tap(p, "eat");
  await expect
    .poll(async () => (await read(p)).dirty, { timeout: 15000 })
    .toBe(1);
  expect((await read(p)).hunger).toBeGreaterThan(95);
  await tap(p, "local");
  await tap(p, "go:sink");
  await expect
    .poll(async () => (await read(p)).dirty, { timeout: 13000 })
    .toBe(0);
  await tap(p, "local");
  await tap(p, "go:oven");
  await tap(p, "prepare:0");
  expect((await read(p)).pantry.meal1).toBe(1);
  await tap(p, "local");
  await tap(p, "go:closet");
  await tap(p, "look:hair");
  await tap(p, "catalog:hair");
  await tap(p, "look:hair:1");
  await p.waitForTimeout(480);
  await p.screenshot({ path: "test-results/fitting.png" });
  await tap(p, "wear:hair:1");
  await p.reload();
  await p.waitForSelector("#player");
  expect((await read(p)).look.hair).toBe(1);
});
test("night rescue cannot skip dinner", async ({ page: p }) => {
  await start(p, {
    place: "garden",
    money: 0,
    time: 1379.9,
    hunger: 2,
    pantry: {},
  });
  await tap(p, "late:rescue");
  await tap(p, "eat");
  await expect
    .poll(async () => (await read(p)).day, { timeout: 39000 })
    .toBe(2);
  expect((await read(p)).hunger).toBeLessThan(25);
});
test("pasture, produce, gems and single paid upgrade", async ({ page: p }) => {
  await start(p, {
    bag: { Strawberry: 2 },
    done: { care: 1 },
    money: 150,
    crystals: 1,
  });
  await tap(p, "local");
  await tap(p, "go:spring");
  await tap(p, "farm:fill");
  await p.screenshot({ path: "test-results/farm.png" });
  for (const id of ["hen", "lamb"]) {
    await tap(p, "local");
    await tap(p, "go:" + id);
    await tap(p, "farm:" + id + ":Strawberry");
    await tap(p, "farm:" + id + ":drink");
    await tap(p, "farm:" + id + ":collect");
  }
  expect((await read(p)).bag.Wool).toBe(1);
  expect((await read(p)).bag.Egg).toBe(2);
  expect((await read(p)).crystals).toBe(2);
  await tap(p, "rewards");
  await tap(p, "rare:soil");
  expect((await read(p)).garden.soil).toBe(1);
  await tap(p, "close");
  await tap(p, "map");
  await tap(p, "travel:cafe");
  await tap(p, "unlock:cafe");
  expect((await read(p)).place).toBe("cafe");
});
test("market period, sleep gate and ten beds survive reload", async ({
  page: p,
}) => {
  await start(p, {
    place: "home",
    hunger: 23,
    time: 1140,
    money: 200,
    done: { care: 1 },
  });
  await tap(p, "local");
  await tap(p, "go:bed");
  await tap(p, "sleep");
  await expect(p.locator("#speech")).toContainText("قبل النوم");
  expect((await read(p)).sleeping).toBe(false);
  await tap(p, "local");
  await tap(p, "go:fridge");
  await expect(p.locator("[data-do='serveMeal:meal6']")).toBeEnabled({
    timeout: 13000,
  });
  await expect(p.locator("[data-do='serveMeal:meal0']")).toHaveCount(0);
  await tap(p, "close");
  await tap(p, "map");
  await tap(p, "travel:garden");
  await tap(p, "home");
  await tap(p, "garden:expansion");
  await tap(p, "home");
  await tap(p, "garden:meadow");
  await p.reload();
  await tap(p, "home");
  await tap(p, "garden:palette2");
  expect((await read(p)).plots.length).toBe(10);
  expect((await read(p)).garden.palette).toBe(2);
});
test("one daily gift per design and memory piano reward", async ({
  page: p,
}) => {
  await start(p, {
    place: "craft",
    money: 150,
    bag: { Rose: 2 },
    unlocked: { craft: true, annex: true },
  });
  await tap(p, "local");
  await tap(p, "go:display0");
  for (let i = 0; i < 4; i++) await tap(p, "work:0");
  await tap(p, "local");
  await tap(p, "go:display0");
  await expect(p.locator("#modal")).toContainText("غداً", { timeout: 13000 });
  expect((await read(p)).money).toBe(169);
  expect((await read(p)).bag.Rose).toBe(1);
  await tap(p, "close");
  await tap(p, "map");
  await tap(p, "travel:annex");
  await tap(p, "local");
  await p.evaluate(() => {
    window.song = [];
    new MutationObserver((list) => {
      for (const m of list)
        if (m.target.matches("#piano .lit"))
          window.song.push(m.target.dataset.do);
    }).observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
  });
  await tap(p, "go:piano");
  await expect(p.locator("#listen")).toContainText("دورك", { timeout: 18000 });
  const seq = await p.evaluate(() => window.song);
  expect(seq.length).toBe(4);
  for (const k of seq) await tap(p, k);
  expect((await read(p)).money).toBe(181);
  expect((await read(p)).done.music).toBe(1);
  await tap(p, "local");
  await tap(p, "go:piano");
  await expect(p.locator("#toast")).toContainText("تدريب اليوم");
  expect((await read(p)).money).toBe(181);
});
test("furniture stores and restores at no extra cost", async ({ page: p }) => {
  await start(p, { place: "home", money: 150, x: 0, z: 2 });
  await tap(p, "home");
  await tap(p, "furniture");
  await tap(p, "furn:fern");
  await tap(p, "apply");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "test-results/home.png" });
  await tap(p, "rotate");
  await tap(p, "store");
  await tap(p, "finish");
  expect((await read(p)).storage.homefern).toBe(1);
  const money = (await read(p)).money;
  await p.reload();
  await tap(p, "home");
  await tap(p, "furniture:1");
  await tap(p, "furn:fern");
  await tap(p, "apply");
  expect((await read(p)).money).toBe(money);
  expect((await read(p)).items.fern).toBeTruthy();
});

test("winter: zero hunger interrupts play and feeds once", async ({
  page: p,
}) => {
  await start(p, {
    place: "garden",
    time: 700,
    hunger: 0,
    money: 0,
    pantry: {},
  });
  await expect(p.locator("#speech")).toContainText("ما فيني");
  await expect
    .poll(async () => (await read(p)).dirty, { timeout: 40000 })
    .toBe(1);
  const data = await read(p);
  expect(data.place).toBe("home");
  expect(data.hunger).toBeGreaterThan(20);
  expect(data.money).toBe(0);
});
test("winter: cat and scarf saved", async ({ page: p }) => {
  await start(p, { place: "home", hunger: 16, money: 100, x: 0, z: 0 });
  await expect(p.locator("#speech")).toBeHidden();
  await tap(p, "local");
  await tap(p, "kitty");
  await expect(p.locator("#ui")).toHaveAttribute("data-cat", "play");
  await tap(p, "local");
  await tap(p, "go:sofa");
  await expect(p.locator("#ui")).toHaveAttribute("data-cat", "lap", {
    timeout: 15000,
  });
  await p.screenshot({ path: "winter-cat.png" });
  await tap(p, "use");
  await tap(p, "local");
  await tap(p, "go:seat2");
  await expect(p.locator("#ui")).toHaveAttribute("data-cat", "feet", {
    timeout: 15000,
  });
  await tap(p, "use");
  await tap(p, "local");
  await tap(p, "go:closet");
  await tap(p, "look:scarf");
  await tap(p, "catalog:scarf");
  await tap(p, "look:scarf:11");
  await tap(p, "wear:scarf:11");
  await p.reload();
  await p.waitForSelector("#player");
  expect((await read(p)).look.scarf).toBe(11);
});
test("winter: play fetch for wool once a day", async ({ page: p }) => {
  await start(p, { place: "home", hunger: 77, x: 0, z: 0, bag: {} });
  await tap(p, "local");
  await tap(p, "kitty");
  for (let count = 1; count <= 4; count++) {
    await expect(p.locator("#ui")).toHaveAttribute("data-cat", "play");
    await p.touchscreen.tap(count % 2 ? 204 : 242, 575);
    await expect
      .poll(async () => (await read(p)).daily.yarn, { timeout: 12000 })
      .toBe(count);
  }
  expect((await read(p)).bag.Wool).toBe(1);
});
test("winter: tap watering badge and harvest", async ({ page: p }) => {
  await start(p, {
    place: "garden",
    x: 2,
    z: 4.5,
    plots: [
      { crop: "Strawberry", water: 0 },
      ...Array(3).fill({ crop: "", water: 0 }),
    ],
  });
  const mark = p.locator(".cropHint").first();
  await expect(mark).toContainText("للسقي");
  await mark.tap({ timeout: 6000 });
  await expect(mark).toContainText("⏳", { timeout: 9000 });
  await expect(mark).toContainText("جاهز", { timeout: 23000 });
  await mark.tap({ timeout: 7000 });
  await expect.poll(async () => (await read(p)).bag.Strawberry).toBe(2);
});
