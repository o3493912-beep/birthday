import { test, expect } from "@playwright/test";
import { returning } from "./legacy.mjs";
test.beforeEach(returning);
import { pathToFileURL } from "node:url";
test.use({
  channel: "msedge",
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
test.setTimeout(180000);
const key = "my-little-world:1";
test("Arabic touch journey", async ({ page: p }) => {
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.addInitScript(() => {
    window.sounds = [];
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.sounds.push([this.buffer.duration, this.loop, this.context.state]);
      return play.apply(this, args);
    };
  });
  const state = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const wait = (n) => p.waitForTimeout(n);
  const tap = async (id) => {
    await p
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .tap({ timeout: 13000 });
  };
  const go = async (id) => {
    await tap("local");
    await tap("go:" + id);
  };
  const shot = async (name) => {
    await wait(700);
    await p.screenshot({ path: "previews/" + name + ".png" });
  };
  const session = await p.context().newCDPSession(p);
  const touch = (type, ...pts) =>
    session.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
    });
  const center = async (selector) => {
    const b = await p.locator(selector).boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5192/birthday/");
  await p.waitForSelector("canvas");
  await shot("phone");
  const fps = () =>
    p.evaluate(
      () =>
        new Promise((resolve) => {
          let n = 0,
            start = performance.now();
          function frame(t) {
            n++;
            if (t - start < 2200) requestAnimationFrame(frame);
            else resolve(Math.round((10000 * n) / (t - start)) / 10);
          }
          requestAnimationFrame(frame);
        }),
    );
  console.log("garden fps", await fps());
  const [x, y] = await center("#stick");
  await touch("Start", [x, y]);
  await touch("Move", [x + 36, y]);
  await wait(640);
  await touch("End");
  await wait(1100);
  expect((await state()).x).toBeGreaterThan(0.2);
  await touch("Start", [130, 430], [260, 430]);
  await touch("Move", [60, 430], [330, 430]);
  await touch("End");
  await shot("zoom");
  await go("mail");
  await tap("close");
  expect((await state()).money).toBe(33);
  await go("plot0");
  await expect
    .poll(async () => (await state()).plots[0].crop, { timeout: 11000 })
    .toBe("");
  await go("plot0");
  await tap("garden:plant:0:Strawberry");
  await go("plot0");
  expect((await state()).plots[0].water).toBeGreaterThan(0);
  await tap("gear");
  await p.locator("#music").tap();
  await tap("close");
  console.log("audio", await p.evaluate(() => sounds.slice(0, 5)));
  expect(
    await p.evaluate(
      () =>
        sounds.some(([n, l, r]) => n > 60 && l && r === "running") &&
        sounds.some(([n]) => n === 1),
    ),
  ).toBeTruthy();
  await tap("map");
  await tap("travel:home");
  await shot("house-phone");
  await go("fridge");
  await tap("pantry:0");
  await tap("close");
  await tap("local");
  await tap("ingredients");
  await tap("take:Milk");
  await tap("close");
  await tap("home");
  await tap("edit");
  await wait(950);
  await touch("Start", [167, 420]);
  await touch("Move", [167, 394]);
  await touch("End");
  await tap("rotate");
  await expect.poll(async () => (await state()).items.seat2[2]).toBe(0);
  await tap("paint");
  await tap("sample:paint:1");
  await tap("apply");
  expect((await state()).paints.homeseat2).toBe(1);
  await shot("edit-mobile");
  await tap("resell");
  await tap("sellConfirm");
  expect((await state()).items.seat2).toBeUndefined();
  await tap("wallpaper");
  await tap("sample:wallpaper:1");
  await tap("apply");
  await tap("finish");
  await tap("map");
  await tap("travel:garden");
  await wait(Math.max(0, (await state()).plots[0].water + 19000 - Date.now()));
  await go("plot0");
  await expect
    .poll(async () => (await state()).bag.Strawberry, { timeout: 12000 })
    .toBe(2);
  await tap("bag");
  await tap("sellFood:Bouquet");
  await tap("sell:Bouquet");
  await tap("close");
  await p.addInitScript((k) => {
    if (sessionStorage.injected) return;
    sessionStorage.injected = "1";
    const a = JSON.parse(localStorage.getItem(k));
    a.done.produce = 1;
    a.money += 300;
    localStorage.setItem(k, JSON.stringify(a));
  }, key);
  await p.reload();
  await tap("map");
  await tap("travel:cafe");
  await tap("unlock:cafe");
  await shot("cafe-phone");
  console.log("cafe fps", await fps());
  await expect(p.locator('[data-do="order:0"]')).toBeEnabled({
    timeout: 12000,
  });
  await shot("seated");
  await tap("order:0");
  const balance = (await state()).money;
  for (const a of ["step0", "step1", "step0", "serve"]) await tap("biz:" + a);
  expect((await state()).money).toBe(balance);
  await tap("order:0");
  await expect
    .poll(async () => (await state()).done.drinks, { timeout: 14000 })
    .toBe(1);
  expect((await state()).money).toBeGreaterThan(balance);
  await expect(p.locator('[data-do="order:0"]')).toContainText("إلى اللقاء");
  await shot("departing");
  await expect(p.locator('[data-do="order:0"]')).toContainText("موكا", {
    timeout: 15000,
  });
  await tap("order:1");
  await p.locator("#mug").waitFor();
  await shot("drink");
  const cocoa = await center('[data-do="biz:step1"]'),
    mug = await center("#mug");
  await touch("Start", cocoa);
  await touch("Move", mug);
  await touch("End");
  await expect.poll(async () => (await state()).business.stage).toBe(1);
  await tap("biz:step1");
  await tap("biz:step2");
  await tap("biz:berry");
  const packed = await state();
  expect(packed.bag.Strawberry).toBe(1);
  expect(packed.business.coffeeTray).toBe(3);
  await p.reload();
  await expect(p.locator('[data-do="order:1"]')).toContainText("توصيل", {
    timeout: 14000,
  });
  await expect(p.locator('[data-do="order:0"]')).toBeDisabled();
  await tap("order:1");
  await expect
    .poll(async () => (await state()).done.drinks, { timeout: 14000 })
    .toBe(2);
  expect((await state()).money).toBeGreaterThan(packed.money);
  await tap("home");
  await tap("biz:upgrade");
  await tap("close");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("map");
  await tap("travel:dessert");
  await tap("unlock:dessert");
  await shot("dessert-phone");
  await tap("order:0");
  await tap("bakebook");
  await tap("cook:recipe:3");
  await tap("cook:stock");
  await p.setViewportSize({ width: 390, height: 844 });
  await shot("bowl-phone");
  const a = await center('[data-do="cook:add:Milk"]'),
    b = await center("#bowl");
  await touch("Start", a);
  await touch("Move", b);
  await touch("End");
  for (const k of [
    "add:Flour",
    "add:Egg",
    "add:Honey",
    "mix",
    "mix",
    "mix",
    "pour",
    "oven",
    "decorate",
    "top:1",
    "pack",
  ])
    await tap("cook:" + k);
  await tap("biz:sweets");
  await tap("biz:pack");
  await tap("order:0");
  await expect
    .poll(async () => (await state()).done.desserts, { timeout: 14000 })
    .toBe(1);
  await p.reload();
  await wait(1400);
  const saved = await state();
  expect(saved.done.desserts).toBe(1);
  expect(saved.business.machine).toBe(1);
  expect(saved.wallpaper).toBe(1);
  await tap("local");
  await tap("bakebook");
  await tap("cook:recipe:1");
  await tap("cook:stock");
  for (const k of [
    "add:Milk",
    "add:Egg",
    "add:Flour",
    "add:Strawberry",
    "mix",
    "mix",
    "mix",
    "flip",
  ])
    await tap("cook:" + k);
  expect((await state()).bag["Berry pancakes"]).toBe(1);
  expect((await state()).bag.Strawberry).toBe(0);
  expect(errors).toEqual([]);
});
test("offline and recovery", async ({ page: p }) => {
  await p.addInitScript(() => {
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.looping = this.buffer.duration;
      return play.apply(this, args);
    };
  });
  await p.context().setOffline(true);
  await p.goto(pathToFileURL("My Little World.html").href);
  await p.waitForSelector("#player");
  await p.locator("#gear").tap();
  await p.locator("[data-do=close]").tap();
  await expect.poll(() => p.evaluate(() => window.looping)).toBeGreaterThan(60);
  await p.addInitScript((k) => {
    if (sessionStorage.injected) return;
    sessionStorage.injected = "1";
    const a = JSON.parse(localStorage.getItem(k));
    a.money = 73;
    localStorage.setItem(k + ":backup", JSON.stringify(a));
    localStorage.setItem(k, "{");
  }, key);
  await p.reload();
  await expect(p.locator("#amount")).toHaveText("73 Coins");
});
test("Wardrobe, showroom, annex, studio and flower workshop", async ({
  page: p,
}) => {
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const state = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const tap = (id) =>
    p
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .tap({ timeout: 14000 });
  const go = async (id) => {
    await tap("local");
    await tap("go:" + id);
  };
  const visit = async (id, buy = false) => {
    await tap("map");
    await tap("travel:" + id);
    if (buy) await tap("unlock:" + id);
  };
  const shot = async (name) => {
    await p.waitForTimeout(850);
    await p.screenshot({ path: "previews/" + name + ".png" });
  };
  await p.goto(process.env.GAME_URL || "http://127.0.0.1:5192/birthday/");
  await tap("gear");
  await tap("close");
  await p.addInitScript((k) => {
    if (sessionStorage.funded) return;
    sessionStorage.funded = "1";
    const a = JSON.parse(localStorage.getItem(k));
    a.money = 600;
    a.done.harvest = 2;
    a.done.care = 2;
    a.bag.Wool = 1;
    localStorage.setItem(k, JSON.stringify(a));
  }, key);
  await p.reload();
  await visit("home");
  await tap("profile");
  await tap("styleShop");
  await tap("catalog:hair");
  await tap("look:hair:1");
  await shot("fitting");
  await tap("wear:hair:1");
  for (const k of ["dye:2", "cut:1", "shoe:2", "hat:1", "bag:2", "glasses:1"]) {
    await tap("profile");
    await tap("styleShop");
    await tap("look:" + k.split(":")[0]);
    await tap("catalog:" + k.split(":")[0]);
    await tap("look:" + k);
    await tap("wear:" + k);
  }
  await p.reload();
  await tap("profile");
  await tap("styleShop");
  await shot("styled");
  const saved = await state();
  expect(saved.look).toMatchObject({
    dye: 2,
    hair: 1,
    cut: 1,
    shoe: 2,
    hat: 1,
    bag: 2,
    glasses: 1,
  });
  expect(saved.owned.hair1).toBe(1);
  await expect(p.locator(".fitting")).toBeVisible();
  await tap("look:hair:0");
  await tap("wear:hair:0");
  await tap("profile");
  await tap("styleShop");
  await expect(p.locator(".fitting")).toBeVisible();
  await tap("look:hair:1");
  await tap("wear:hair:1");
  expect((await state()).money).toBe(saved.money);
  await tap("home");
  await tap("furniture");
  await tap("furn:shelf");
  await tap("apply");
  expect((await state()).items.shelf).toBeTruthy();
  await tap("finish");
  await visit("annex", true);
  await tap("home");
  await tap("furniture");
  await tap("furn:sofa");
  await tap("apply");
  expect((await state()).annex.sofa).toBeTruthy();
  await tap("finish");
  await tap("home");
  await tap("edit");
  await shot("annex-before");
  const input = await p.context().newCDPSession(p);
  for (const [type, x, y] of [
    ["touchStart", 329, 504],
    ["touchMove", 294, 394],
    ["touchEnd", 0, 0],
  ]) {
    await input.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 0 }],
    });
  }
  await tap("rotate");
  await tap("paint");
  await tap("sample:paint:1");
  await tap("apply");
  const moved = (await state()).annex.sofa;
  expect(moved[1]).toBeLessThan(0);
  expect(moved[2]).toBe(1);
  await shot("annex-after");
  await tap("finish");
  await visit("studio", true);
  await go("display0");
  await tap("look:fabric:2");
  await tap("wear:fabric:2");
  await visit("orchard", true);
  await shot("orchard");
  await go("display0");
  await expect
    .poll(async () => (await state()).bag.Rose, { timeout: 10000 })
    .toBe(1);
  await visit("craft", true);
  const balance = (await state()).money;
  await go("display0");
  for (let i = 0; i < 4; i++) {
    await tap("work:0");
    expect((await state()).business.work0).toBe((i + 1) % 4);
  }
  await p.reload();
  await p.waitForSelector("#player");
  const final = await state();
  expect(final.money).toBe(balance + 19);
  expect(final.look.fabric).toBe(2);
  expect(final.annex.sofa).toEqual(moved);
  expect(final.paints.annexsofa).toBe(1);
  expect(final.items.shelf).toBeTruthy();
  expect(errors).toEqual([]);
});

test("Offline pastry counter and new recipes on a small phone", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 360, height: 740 });
  await p.context().setOffline(true);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (id) =>
    p
      .locator('[data-do="' + id + '"]:visible')
      .first()
      .tap({ timeout: 13000 });
  await p.goto(pathToFileURL("My Little World.html").href);
  await tap("gear");
  await tap("close");
  await p.addInitScript((k) => {
    if (sessionStorage.recipeTest) return;
    sessionStorage.recipeTest = "1";
    const a = JSON.parse(localStorage.getItem(k));
    a.money = 160;
    a.unlocked.dessert = true;
    a.place = "dessert";
    a.x = 0;
    a.z = 1.9;
    a.bag.Carrot = 1;
    localStorage.setItem(k, JSON.stringify(a));
  }, key);
  await p.reload();
  await tap("order:0");
  await tap("bakebook");
  await tap("cook:learn:10");
  const products = ["Cupcake", "Cookies", "Donut", "Pastry", "Carrot cake"];
  for (const [j, extra] of [
    "Sugar",
    "Cocoa",
    "Sugar",
    "Honey",
    "Carrot",
  ].entries()) {
    await tap("cook:recipe:" + (j + 6));
    await tap("cook:stock");
    await expect(p.locator("article")).toBeVisible();
    expect(
      await p
        .locator("article")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
    for (const action of [
      "add:Milk",
      "add:Egg",
      "add:Flour",
      "add:" + extra,
      "mix",
      "mix",
      "mix",
      "pour",
      "oven",
      "decorate",
      "top:" + (j % 3),
      "pack",
    ])
      await tap("cook:" + action);
    if (j < 4) await tap("cook:book");
  }
  await p.reload();
  await p.waitForSelector("#player");
  const data = await p.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  for (const id of products) expect(data.bag[id]).toBe(1);
  expect(data.bag.Carrot).toBe(0);
  expect(data.recipes["Carrot cake"]).toBe(true);
  expect(errors).toEqual([]);
});
