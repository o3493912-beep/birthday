import { test, expect } from "@playwright/test";
import { returning } from "./legacy.mjs";
test.beforeEach(returning);
test.use({
  channel: "msedge",
  isMobile: true,
  hasTouch: true,
  viewport: { width: 412, height: 915 },
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
test.setTimeout(75000);
const key = "my-little-world:1";
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const tap = (p, key) =>
  p
    .locator('[data-do="' + key + '"]:visible')
    .first()
    .tap({ timeout: 12000 });
async function seed(p, patch) {
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5192/birthday/");
  await tap(p, "gear");
  await tap(p, "close");
  await p.addInitScript(
    ({ key, patch }) => {
      if (sessionStorage.seeded) return;
      const data = JSON.parse(localStorage.getItem(key));
      Object.assign(data, patch);
      for (const [k, v] of Object.entries(patch))
        if (v === null) delete data[k];
      localStorage.setItem(key, JSON.stringify(data));
      sessionStorage.seeded = "1";
    },
    { key, patch },
  );
  await p.reload();
  await p.waitForSelector("#player", { state: "attached" });
}
const shot = async (p, file) => {
  await p.waitForTimeout(400);
  return p.screenshot({ path: test.info().outputPath(file + ".png") });
};
test("11pm blocks play until morning, resets the daily counters and delivers one new letter", async ({
  page: p,
}) => {
  await seed(p, {
    time: 1378,
    day: 1,
    done: { mail: 1 },
    daily: { mail: 1 },
    mailDay: 1,
  });
  await tap(p, "bag");
  await expect(p.locator("#dream")).toBeVisible({ timeout: 18000 });
  await expect(p.locator("#player")).toBeHidden();
  await p.waitForTimeout(2200);
  await shot(p, "sleep");
  await expect(p.locator("#routine[data-phase=wake]")).toBeVisible({
    timeout: 10000,
  });
  expect(await read(p)).toMatchObject({
    day: 2,
    time: 480,
    energy: 100,
    sleeping: false,
    crystals: 0,
  });
  expect((await read(p)).daily).toEqual({});
  await tap(p, "map");
  await tap(p, "travel:garden");
  await expect(p.locator("#newMail")).toBeVisible();
  await tap(p, "local");
  await tap(p, "go:mail");
  await expect(p.locator(".letter")).toContainText("عسل", { timeout: 10000 });
  await expect(p.locator("#newMail")).toBeHidden();
  await tap(p, "close");
  await tap(p, "local");
  await tap(p, "go:mail");
  await expect(p.locator(".letter")).toBeVisible();
  expect((await read(p)).bag.Honey).toBe(1);
  await tap(p, "close");
  await expect(p.locator("[data-do=journal]")).toHaveCount(0);
  await tap(p, "rewards");
  await expect(p.locator("[data-do='rare:soil']")).toBeDisabled();
  await p.reload();
  await p.waitForSelector("#player");
  await expect(p.locator("#newMail")).toBeHidden();
  expect((await read(p)).crystals).toBe(0);
});
test("critical hunger waits for breakfast, table waits for explicit eating", async ({
  page: p,
}) => {
  await seed(p, { hunger: 9, bag: {} });
  await expect(p.locator("#speech")).toContainText("أفطر");
  for (const k of [
    "map",
    "travel:home",
    "local",
    "go:fridge",
    "serveMeal:meal0",
  ])
    await tap(p, k);
  await expect(p.locator("[data-do=eat]")).toBeVisible({ timeout: 40000 });
  await p.waitForTimeout(1200);
  await shot(p, "meal");
  const before = await read(p);
  expect(before.pantry.meal0).toBe(1);
  expect(before.hunger).toBeLessThan(9);
  await tap(p, "eat");
  await expect(p.locator("#routine")).toBeHidden({ timeout: 8000 });
  const after = await read(p);
  expect(after.pantry.meal0).toBe(0);
  expect(after.hunger).toBeGreaterThan(22);
  expect(after.daily.eat).toBe(1);
  expect(after.done.sell).toBeUndefined();
});
test("legacy inventory, preview cancellation, design persistence and food sale confirmation", async ({
  page: p,
}) => {
  const old = {
    money: 184,
    look: { hair: 1 },
    owned: { hair1: 1 },
    bag: { Strawberry: 3 },
    floor: 2,
    wallpaper: 1,
  };
  await seed(p, {
    ...old,
    hunger: null,
    energy: null,
    crystals: null,
    speed: 0,
    quality: 0,
  });
  await tap(p, "map");
  await shot(p, "atlas");
  await tap(p, "travel:home");
  await tap(p, "home");
  await tap(p, "edit");
  await tap(p, "floor");
  await tap(p, "sample:floor:1");
  await shot(p, "floor");
  expect(await read(p)).toMatchObject({ ...old, speed: 1, quality: 2 });
  await tap(p, "close");
  await tap(p, "finish");
  await tap(p, "bag");
  await shot(p, "inventory");
  await tap(p, "sellFood:Strawberry");
  await tap(p, "close");
  await p.reload();
  await p.waitForSelector("#player");
  expect(await read(p)).toMatchObject(old);
  await tap(p, "profile");
  await tap(p, "styleShop");
  await tap(p, "look:hair:0");
  await tap(p, "close");
  expect(await read(p)).toMatchObject(old);
});
test("home cooking uses supplies and keeps desserts separate", async ({
  page: p,
}) => {
  await seed(p, {
    done: { food: 1 },
    bag: { Egg: 1, Milk: 1, Flour: 1 },
    hunger: 32,
  });
  for (const id of ["map", "travel:home", "local", "go:oven", "prepare:0"])
    await tap(p, id);
  const cooked = await read(p);
  expect(cooked.pantry.meal1).toBe(1);
  for (const id of ["local", "go:fridge", "serveMeal:meal1"]) await tap(p, id);
  await expect(p.locator("#routine[data-phase=ready]")).toBeVisible({
    timeout: 15000,
  });
  await tap(p, "eat");
  await expect(p.locator("#routine")).toBeHidden({ timeout: 9000 });
  const eaten = await read(p);
  expect(eaten.pantry.meal1).toBe(0);
  expect(eaten.money).toBe(cooked.money);
  expect(eaten.hunger).toBeGreaterThan(65);
  expect(eaten.done.eat).toBe(1);
});
test("wall colour preview, furniture cancellation and flower arrangement in the hobby room", async ({
  page: p,
}) => {
  await seed(p, {
    money: 190,
    done: { care: 1, harvest: 2 },
    bag: { Rose: 1 },
  });
  for (const id of [
    "map",
    "travel:annex",
    "unlock:annex",
    "home",
    "edit",
    "wallTone",
    "sample:wallTone:3",
  ])
    await tap(p, id);
  await shot(p, "rose-wall");
  expect((await read(p)).wallTone).toBe(0);
  for (const id of [
    "apply",
    "finish",
    "home",
    "furniture",
    "furn:shelf",
    "close",
  ])
    await tap(p, id);
  expect((await read(p)).annex.shelf).toBeUndefined();
  const money = (await read(p)).money;
  for (const id of [
    "map",
    "travel:craft",
    "unlock:craft",
    "local",
    "go:display0",
    "work:0",
    "work:0",
    "work:0",
    "work:0",
  ])
    await tap(p, id);
  await p.reload();
  await p.waitForSelector("#player");
  expect(await read(p)).toMatchObject({
    wallTone: 3,
    money: money - 28 + 19,
    bag: { Rose: 0 },
  });
});
test("second phone profile requires its own password and starts with independent progress", async ({
  page: p,
  browser,
}) => {
  await seed(p, { money: 274, crystals: 8, day: 7 });
  const { mockRows, example } = await import("./legacy.mjs");
  const phone = await browser.newContext({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 360, height: 740 },
    deviceScaleFactor: 2,
  });
  try {
    const q = await phone.newPage();
    await mockRows(q);
    await q.goto(p.url());
    await expect(q.locator("#pw")).toBeVisible();
    await expect(q.locator("canvas")).toHaveCount(0);
    expect(await read(q)).toBeNull();
    await q.fill("#pw", example);
    await q.tap("#unlockBtn");
    await q.tap("#whatsNew button");
    await tap(q, "gear");
    await tap(q, "close");
    expect(await read(q)).toMatchObject({ day: 1, money: 25, crystals: 0 });
    for (const [width, height] of [
      [360, 740],
      [844, 390],
      [412, 915],
      [320, 640],
    ]) {
      await q.setViewportSize({ width, height });
      await tap(q, "map");
      await q.waitForTimeout(350);
      expect(await q.evaluate(() => document.documentElement.scrollWidth)).toBe(
        width,
      );
      const atlas = q.locator("article");
      expect(
        await atlas.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1);
      await tap(q, "close");
      await q.waitForTimeout(200);
      await shot(q, "phone-" + width);
      expect(
        await q.evaluate(() =>
          Array.from(
            document.querySelectorAll(
              "#dock button,#gear,#money,#player,#clock",
            ),
          ).every((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.x >= 0 &&
              r.right <= innerWidth + 1 &&
              r.y >= 0 &&
              r.bottom <= innerHeight + 1
            );
          }),
        ),
      ).toBe(true);
    }
  } finally {
    await phone.close();
  }
  expect(await read(p)).toMatchObject({ money: 274, crystals: 8, day: 7 });
});
test("seated orbit, evening fatigue and recovery when reloading mid-sleep", async ({
  page: p,
}) => {
  await seed(p, { time: 1120, day: 4 });
  await shot(p, "evening");
  for (const k of ["map", "travel:home", "local", "go:seat2"]) await tap(p, k);
  await expect(p.locator("#prompt")).toHaveText("انهضي", { timeout: 12000 });
  const input = await p.context().newCDPSession(p);
  for (let j = 0; j < 4; j++) {
    await shot(p, "chair-" + j);
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 80, y: 375, id: 1 }],
    });
    for (let x = 100; x <= 320; x += 20)
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x, y: 375, id: 1 }],
      });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(p.locator("#prompt")).toHaveText("انهضي");
  }
  await tap(p, "use");
  expect((await read(p)).energy).toBeLessThan(30);
  for (const k of ["local", "go:bed", "sleep"]) await tap(p, k);
  await expect(p.locator("#dream")).toBeVisible({ timeout: 12000 });
  await p.reload();
  await expect(p.locator("#dream")).toBeVisible({ timeout: 12000 });
  await expect(p.locator("#routine[data-phase=wake]")).toBeVisible({
    timeout: 12000,
  });
  expect(await read(p)).toMatchObject({
    day: 5,
    energy: 100,
    sleeping: false,
    time: 480,
  });
});
