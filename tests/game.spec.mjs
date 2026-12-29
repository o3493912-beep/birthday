import { test, expect } from "@playwright/test";
import { returning, endpoint } from "./legacy.mjs";
test.beforeEach(returning);
test.use({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  viewport: { width: 1280, height: 800 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
test.setTimeout(180000);
test("Sama’s first day", async ({ page: p }) => {
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("my-little-world:1")));
  const click = (id) =>
    p
      .locator('[data-do="' + id + '"]')
      .first()
      .click({ timeout: 10000 });
  const go = async (id) => {
    await click("map");
    await click("go:" + id);
  };
  const see = async (text) =>
    expect(p.locator("#modal")).toContainText(text, { timeout: 15000 });
  const delay = (t) => p.waitForTimeout(t);
  const shot = (name) =>
    p.screenshot({ path: test.info().outputPath(name + ".png") });
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5192/birthday/");
  await p.waitForSelector("#player");
  await delay(1600);
  await p.mouse.click(779, 310);
  await see("عزيزتي سما");
  expect((await state()).money).toBe(33);
  await click("close");
  await go("plot0");
  await expect
    .poll(async () => (await state()).plots[0].crop, { timeout: 12000 })
    .toBe("");
  await go("plot0");
  await click("garden:plant:0:Strawberry");
  await go("plot0");
  await delay(500);
  await shot("water");
  expect((await state()).plots[0].water).toBeGreaterThan(0);
  await click("bag");
  await click("sell:Bouquet");
  await click("close");
  await go("door");
  await expect
    .poll(async () => (await state()).inside, { timeout: 15000 })
    .toBe(true);
  await delay(1100);
  await shot("arrival");
  await go("fridge");
  await see("الثلاجة");
  await delay(600);
  await shot("fridge");
  for (const x of ["Milk", "Egg", "Flour"]) await click("take:" + x);
  await click("close");
  await go("oven");
  await see("دفتر الوصفات");
  await click("cook:recipe:0");
  await p.locator('[data-do="cook:add:Egg"]').dragTo(p.locator("#bowl"));
  await click("cook:add:Milk");
  await click("cook:add:Flour");
  for (let n = 0; n < 3; n++) await click("cook:mix");
  await click("cook:flip");
  expect((await state()).bag.Pancakes).toBe(1);
  for (const ingredient of ["Egg", "Milk", "Flour"])
    expect((await state()).bag[ingredient]).toBe(0);
  await click("close");
  await click("home");
  await click("edit");
  await delay(1600);
  await shot("edit");
  await p.mouse.move(543, 494);
  await p.mouse.down();
  await p.mouse.move(535, 397, { steps: 8 });
  await p.mouse.up();
  await click("rotate");
  expect((await state()).items.seat2[1]).toBeLessThan(1);
  expect((await state()).items.seat2[2]).toBe(0);
  await click("style");
  await click("sample:style:1");
  await click("apply");
  await click("finish");
  await click("map");
  await click("travel:garden");
  await delay(800);
  const z = (await state()).z;
  await p.keyboard.down("s");
  await delay(420);
  await shot("walk");
  await delay(400);
  await p.keyboard.up("s");
  await delay(1200);
  expect((await state()).z).toBeGreaterThan(z + 0.3);
  await p.mouse.move(530, 445);
  await p.mouse.down();
  await p.mouse.move(661, 425, { steps: 5 });
  await p.mouse.up();
  await p.mouse.wheel(0, -240);
  await delay(850);
  await shot("orbit");
  await delay(Math.max(0, (await state()).plots[0].water + 18700 - Date.now()));
  await go("plot0");
  await delay(3600);
  await shot("harvest");
  await expect
    .poll(async () => (await state()).bag.Strawberry, { timeout: 10000 })
    .toBe(2);
  const saved = await state();
  await p.reload();
  await p.waitForSelector("#player");
  await delay(1300);
  const loaded = await state();
  expect(loaded.money).toBe(saved.money);
  expect(loaded.style).toBe(1);
  expect(loaded.bag).toEqual(saved.bag);
  expect(loaded.items).toEqual(saved.items);
  expect(loaded.z).toBeCloseTo(saved.z, 1);
  expect(errors).toEqual([]);
});
test("Home activities, camera and daily tasks", async ({ page: p }) => {
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  const state = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem("my-little-world:1")));
  const click = (id) =>
    p
      .locator('[data-do="' + id + '"]')
      .first()
      .click({ timeout: 10000 });
  const go = async (id) => {
    await click("map");
    await click("go:" + id);
  };
  const shot = (name) =>
    p.screenshot({ path: test.info().outputPath(name + ".png") });
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5192/birthday/");
  await p.waitForSelector("#player");
  await click("gear");
  await expect(p.locator("[data-do=speed]")).toHaveCount(0);
  await click("hints");
  await click("close");
  expect((await state()).speed).toBe(1);
  await go("pond");
  await expect
    .poll(async () => (await state()).bag.Shell, { timeout: 12000 })
    .toBe(1);
  await click("bag");
  await click("sell:Shell");
  await click("close");
  await click("shop");
  await click("buy:Milk");
  await click("furniture");
  await click("furn:fern");
  await click("apply");
  expect((await state()).items.fern).toBeTruthy();
  await p.waitForTimeout(800);
  await p.mouse.click(494, 416);
  await expect(p.locator("#prompt")).toContainText("انهضي", {
    timeout: 5000,
  });
  await p.waitForTimeout(740);
  await shot("seat");
  await p.keyboard.press("f");
  await go("closet");
  await click("look:dress:1");
  await click("dress:1");
  expect((await state()).outfit).toBe(1);
  await go("bed");
  await click("sleep");
  await expect
    .poll(async () => (await state()).day, { timeout: 18000 })
    .toBe(2);
  await p.reload();
  await p.waitForSelector("#player");
  await expect(p.locator("#place")).toContainText("بيت الورد");
  await go("exit");
  await expect
    .poll(async () => (await state()).inside, { timeout: 12000 })
    .toBe(false);
  await p.keyboard.down("Shift");
  await p.keyboard.down("ArrowUp");
  await p.waitForTimeout(1000);
  await p.keyboard.up("ArrowUp");
  await p.keyboard.up("Shift");
  await p.waitForTimeout(1100);
  expect((await state()).z).toBeGreaterThan(1.28);
  await p.mouse.move(330, 414);
  await p.mouse.down();
  await p.mouse.move(856, 414, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(800);
  await shot("wall");
  await p.mouse.move(856, 414);
  await p.mouse.down();
  await p.mouse.move(330, 414, { steps: 10 });
  await p.mouse.up();
  await p.waitForTimeout(800);
  await p.keyboard.press("f");
  await p.waitForTimeout(810);
  expect((await state()).inside).toBe(true);
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.waitForTimeout(600);
  await shot("wide");
  expect(errors).toEqual([]);
});
test("Portable edition needs only the password endpoint", async ({
  page: p,
}) => {
  const { pathToFileURL } = await import("node:url");
  const requests = [],
    errors = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("My Little World.html").href);
  await p.waitForSelector("#player", { timeout: 12000 });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: test.info().outputPath("garden.png") });
  await p.mouse.click(779, 310);
  await expect(p.locator("#modal")).toContainText("عزيزتي سما", {
    timeout: 12000,
  });
  await p.reload();
  await expect(p.locator("#amount")).toHaveText("33 Coins");
  expect(requests).toEqual([endpoint, endpoint]);
  expect(errors).toEqual([]);
});
