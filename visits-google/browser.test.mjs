import test from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit, devices, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fixture } from "./fixture.mjs";
import { endpoint, example, rows } from "../tests/legacy.mjs";

async function runBrowser(t, options = {}, engine = chromium) {
  const f = await fixture();
  assert.equal(f.get().status, 405);
  assert.equal(f.post({ action: "visits", token: "0".repeat(64) }).status, 401);
  const game = "https://o3493912-beep.github.io/birthday/";
  const browser = await engine.launch({
    channel: process.env.CI || engine === webkit ? undefined : "msedge",
    args: engine === webkit ? [] : ["--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    ...options,
    // Keep the device viewport and touch profile, but bound software raster work
    // when several game tabs share a CPU-only Actions runner.
    ...(process.env.CI ? { deviceScaleFactor: 1 } : {}),
  });
  const sent = [],
    errors = [];
  const headers = { "Access-Control-Allow-Origin": "*" };
  context.on("page", (page) =>
    page.on("pageerror", (e) => errors.push(e.message)),
  );
  const network = { fail: 0, offset: 0, deny: false };
  await context.route("**/*", async (route) => {
    const req = route.request(),
      url = req.url();
    if (url === endpoint && req.method() === "GET")
      return route.fulfill({ json: network.deny ? [] : rows, headers });
    if (url === process.env.VITE_VISITS_URL && req.method() === "POST") {
      const packet = JSON.parse(req.postData());
      sent.push(packet);
      if (packet.action === "write" && network.fail > 0) {
        network.fail--;
        return route.fulfill({ json: { status: 503 }, headers });
      }
      const response = f.post(packet);
      if (packet.action === "write" && network.dropReply) {
        network.dropReply = false;
        return route.abort("connectionreset");
      }
      if (response.now && network.offset)
        response.now = new Date(Date.now() + network.offset).toISOString();
      return route.fulfill({ json: response, headers });
    }
    if (url.startsWith(game)) {
      const file = url.slice(game.length).split("?")[0] || "index.html";
      if (file === "index.html" || /^assets\/[\w.-]+$/.test(file))
        return route.fulfill({
          body: await readFile("dist/" + file),
          contentType: {
            ".js": "text/javascript",
            ".html": "text/html",
            ".css": "text/css",
            ".woff2": "font/woff2",
            ".mp3": "audio/mpeg",
          }[extname(file)],
        });
    }
    errors.push(new URL(url).origin);
    return route.abort();
  });
  const page = await context.newPage();
  return { page, context, game, network, sent, errors, f };
}

test("Normal URL: no unauthenticated visits, automatic encrypted write, owner, refresh, logout and opt-out", async (t) => {
  const { page, context, game, network, sent, errors, f } = await runBrowser(t);
  await page.goto(game);
  await page.waitForSelector("#pw");
  await page.fill("#pw", "wrong");
  await page.tap("#unlockBtn");
  await expect(page.locator("#load-note")).toContainText("غير صحيحة");
  network.deny = true;
  await page.fill("#pw", example);
  await page.tap("#unlockBtn");
  await expect(page.locator("#load-note")).toContainText("تعذّر");
  assert.equal(sent.length, 0);
  network.deny = false;
  await page.tap("#unlockBtn");
  await page.waitForSelector("#player");
  await expect.poll(() => f.rows.length, { timeout: 10000 }).toBe(2);
  const first = sent[0];
  assert.equal(first.action, "write");
  assert.equal(f.post({ ...first, seq: 2 }).status, 403);
  assert.equal(f.post(first).status, 200);
  assert.equal(f.rows.length, 2);
  await page.tap("#whatsNew button");
  await page.tap('[data-do="bag"]');
  await page.tap('[data-do="bag:2"]');
  await page.tap('[data-do="ingredients"]');
  await page.tap('[data-do="buy:Milk"]');
  const money = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("my-little-world:1")).money,
    );
  assert.equal(await money(), 22);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await expect.poll(() => f.rows[1][1]).toBeGreaterThan(1);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect.poll(() => f.rows[1][1]).toBeGreaterThan(2);
  const seq = f.rows[1][1];
  f.post(first);
  assert.equal(f.rows[1][1], seq);
  assert.equal(f.rows.length, 2);
  assert.ok(
    !/browser|Windows|Chrome|Milk|money|profile/.test(JSON.stringify(f.rows)),
  );
  const me = await context.newPage();
  await me.goto(game + "?me");
  await expect(me.locator("#visit-login")).toBeVisible();
  const login = async (password) => {
    await expect(me.locator("[name=name]")).toBeHidden();
    await me.fill("[name=password]", password);
    await me.fill("[name=code]", f.otp.generate());
    await me.tap("#visit-login button");
  };
  await login("wrong");
  await expect(me.locator("[role=status]")).toContainText("بيانات الدخول");
  await login(f.password);
  await expect(me.locator("#visits article")).toHaveCount(1, {
    timeout: 10000,
  });
  await expect(me.locator("#visits article")).toContainText("آخر اتصال");
  await expect(me.locator("#visits article")).toContainText("آخر نشاط");
  await expect(me.locator("#visits article")).toContainText("المتصفح");
  assert.equal(f.rows.length, 2);
  network.offset = 150000;
  await me.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(me.locator("#visits article")).toContainText(
    "وقت الانتهاء تقديري",
  );
  network.offset = 0;
  const auth = sent.filter((x) => x.action === "login").at(-1);
  assert.equal(f.post(auth).status, 401);
  const read = sent.find((x) => x.action === "visits");
  assert.equal(f.post(read).rows.length, 1);
  f.rows.push(["s_corrupt", 1, "c_invalid"]);
  assert.equal(await money(), 22);
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await expect(me.locator("#visits article h3 span")).toHaveText(
    "انتهت الجلسة",
    {
      timeout: 16000,
    },
  );
  await expect(me.locator("[role=status]")).toContainText("فك تشفير");
  const session = f.props.VISITS_SESSION;
  f.props.VISITS_SESSION = JSON.stringify({
    ...JSON.parse(session),
    expires: 0,
  });
  assert.equal(f.post(read).status, 401);
  f.props.VISITS_SESSION = session;
  await me.tap("#leave");
  await expect.poll(() => f.post(read).status).toBe(401);
  await page.goto(game + "?sharing");
  const checkbox = page.getByRole("checkbox");
  await expect(page.locator("#player,#lock,#visit-login")).toHaveCount(0);
  await expect(checkbox).toBeChecked();
  await checkbox.uncheck();
  await page.tap("button");
  await page.waitForSelector("#player");
  await expect(page).toHaveURL(game);
  const writes = () => sent.filter((p) => p.action === "write").length;
  const before = writes();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await page.waitForTimeout(1200);
  assert.equal(writes(), before);
  assert.equal(await money(), 22);
  assert.equal(await page.evaluate(() => localStorage.getItem("pw")), example);
  await page.goto(game + "?sharing");
  await expect(checkbox).not.toBeChecked();
  assert.ok(
    !JSON.stringify(sent).includes(example) &&
      !JSON.stringify(sent).includes(f.password),
  );
  assert.deepEqual(errors, []);
});

test("Remember Me on Android: transient error, heartbeat, offline recovery and duplicate events", async (t) => {
  const { page, context, game, network, sent, errors, f } = await runBrowser(
    t,
    devices["Pixel 7"],
  );
  network.fail = 1;
  await page.addInitScript(
    (p) => localStorage.setItem("sk_pw", JSON.stringify(p)),
    example,
  );
  await page.clock.install();
  // A row is visible to the fixture before Chromium processes its response.
  // Wait for the client to arm the heartbeat before advancing virtual time.
  await page.addInitScript(() => {
    const timer = window.setTimeout.bind(window);
    window.setTimeout = (fn, delay, ...args) => {
      const id = timer(fn, delay, ...args);
      if (delay > 30000 && delay <= 45000) window.heartbeatArmed = true;
      return id;
    };
  });
  await page.goto(game);
  await page.waitForSelector("#player");
  await expect.poll(() => sent.length).toBe(1);
  await expect.poll(() => f.rows.length, { timeout: 10000 }).toBe(2);
  assert.equal(sent.length, 2);
  await page.waitForFunction(() => window.heartbeatArmed, null, { timeout: 20000 });
  await page.clock.fastForward(46000);
  await expect.poll(() => sent.length, { timeout: 15000 }).toBe(3);
  await context.setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  await page.clock.fastForward(98000);
  assert.equal(sent.length, 3);
  await context.setOffline(false);
  await expect.poll(() => sent.length).toBe(4);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) {
      window.dispatchEvent(new Event("online"));
      document.dispatchEvent(new Event("visibilitychange"));
    }
  });
  await page.waitForTimeout(500);
  assert.equal(sent.length, 4);
  assert.equal(new Set(sent.map((p) => p.id)).size, 1);
  assert.deepEqual(
    sent.map((p) => p.seq),
    [1, 2, 3, 4],
  );
  assert.equal(f.rows.length, 2);
  assert.equal(f.rows[1][1], 4);
  assert.deepEqual(errors, []);
});

test("Independent tabs: sessions start only after each successful login without Remember Me", async (t) => {
  const { page, context, game, sent, f } = await runBrowser(t);
  const other = await context.newPage();
  for (const tab of [page, other]) {
    const count = sent.length;
    await tab.goto(game);
    await expect(tab.locator("#pw")).toBeVisible();
    assert.equal(sent.length, count);
    await tab.uncheck("#rem");
    await tab.fill("#pw", example);
    await tab.tap("#unlockBtn");
    await tab.waitForSelector("#player");
    await expect.poll(() => sent.length).toBe(count + 1);
    assert.equal(await tab.evaluate(() => localStorage.getItem("pw")), null);
  }
  assert.notEqual(sent[0].id, sent[1].id);
  assert.equal(f.rows.length, 3);
  await other.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await expect.poll(() => sent.length).toBe(3);
  assert.equal(sent[2].id, sent[1].id);
  assert.equal(f.rows.length, 3);
  assert.equal(f.rows[1][1], 1);
  assert.equal(f.rows[2][1], 2);
});

test("Desktop: previous opt-out, re-enable and stop sharing across tabs", async (t) => {
  const { page, context, game, sent, f } = await runBrowser(t, {
    isMobile: false,
    hasTouch: false,
    viewport: { width: 1200, height: 800 },
  });
  await page.goto(game);
  await page.evaluate((p) => {
    localStorage.setItem("pw", p);
    localStorage.setItem("mlw-monitor-v1", "no");
  }, example);
  await page.reload();
  await page.waitForSelector("#player");
  await page.waitForTimeout(750);
  assert.equal(sent.length, 0);
  await page.goto(game + "?sharing");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByRole("checkbox").check();
  await page.click("button");
  await page.waitForSelector("#player");
  await expect.poll(() => f.rows.length).toBe(2);
  const second = await context.newPage();
  await second.goto(game + "?sharing");
  await second.getByRole("checkbox").uncheck();
  await second.click("button");
  await second.waitForSelector("#player");
  const count = sent.length;
  await second.goto(game + "?sharing");
  await second.getByRole("checkbox").check();
  await second.click("button");
  await second.waitForSelector("#player");
  await expect.poll(() => sent.length).toBe(count + 1);
  assert.notEqual(sent.at(-1).id, sent[0].id);
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await page.waitForTimeout(850);
  assert.equal(sent.length, count + 1);
  assert.equal(f.rows.length, 3);
});

test("Invalid remembered credentials never write; lost acknowledgement updates the original row", async (t) => {
  const { page, game, network, sent, f } = await runBrowser(t);
  await page.addInitScript(() => {
    localStorage.setItem("sk_pw", JSON.stringify("incorrect"));
    localStorage.setItem("pw", "invalid");
  });
  await page.goto(game);
  await expect(page.locator("#pw")).toBeVisible();
  assert.equal(sent.length, 0);
  network.dropReply = true;
  await page.fill("#pw", example);
  await page.tap("#unlockBtn");
  await page.waitForSelector("#player");
  await expect.poll(() => f.rows[1]?.[1], { timeout: 15000 }).toBe(2);
  assert.equal(f.rows.length, 2);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].id, sent[1].id);
  assert.equal(f.post(sent[0]).status, 200);
  assert.equal(f.rows[1][1], 2);
});

test("iPhone profile: remembered login, visit fields and no duplicates on resume", async (t) => {
  const { page, context, game, sent, f } = await runBrowser(
    t,
    devices["iPhone 13"],
    process.env.MLW_WEBKIT === "1" ? webkit : chromium,
  );
  await page.addInitScript((p) => localStorage.setItem("pw", p), example);
  await page.goto(game);
  await expect.poll(() => f.rows.length, { timeout: 15000 }).toBe(2);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await expect.poll(() => sent.length).toBe(2);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  await expect.poll(() => sent.length).toBe(3);
  assert.equal(f.rows.length, 2);
  const me = await context.newPage();
  await me.goto(game + "?me");
  await me.check("[name=trust]");
  await me.fill("[name=password]", f.password);
  await me.fill("[name=code]", f.otp.generate());
  await me.click("#visit-login button");
  await expect(me.locator("#visits article")).toHaveCount(1, {
    timeout: 10000,
  });
  await expect(me.locator("#visits article")).toContainText("Safari");
  await expect(me.locator("#visits summary")).toContainText("عدد الزيارات 1");
  await expect(me.locator("#dailyAverage")).toContainText("متوسط الأيام المعروضة");
  await me.tap("#visits summary");
  await expect(me.locator("#visits article")).toBeHidden();
  await me.tap("#visits summary");
  await expect(me.locator("#visits article")).toBeVisible();
  await expect(me.locator("#visits article")).toContainText("iPhone");
  await expect(me.locator(".visit-times bdi")).toHaveCount(3);
  await me.reload();
  await expect(me.locator("#visits article")).toContainText("iPhone");
  assert.equal(sent.filter((p) => p.action === "login").length, 1);
  assert.ok(
    JSON.parse(f.props.VISITS_SESSION).expires > Date.now() + 29 * 86400000,
  );
  const write = sent.find((p) => p.action === "write");
  const second = await context.newPage();
  await second.goto(game);
  await second.waitForSelector("#player", { timeout: 45000 });
  await expect.poll(() => f.rows.length, { timeout: 15000 }).toBe(3);
  const otherId = f.rows[2][0];
  const before = sent.filter((p) => p.action === "write").length;
  assert.equal(f.post({ action: "remove", id: write.id }).status, 401);
  me.once("dialog", (d) => d.accept());
  await me.getByText("حذف الزيارة").click();
  await expect(me.locator("#visits article")).toHaveCount(1);
  await expect.poll(() => f.rows[1][2] === "").toBe(true);
  await page.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    ),
  );
  await expect
    .poll(() => sent.filter((p) => p.action === "write").length)
    .toBeGreaterThan(before);
  assert.equal(f.rows[2][0], otherId);
  assert.ok(f.rows[2][2]);
  assert.equal(f.rows[1][2], "");
  f.post(write);
  assert.equal(f.rows[1][2], "");
  await me.click("#leave");
  await expect.poll(() => f.props.VISITS_SESSION).toBeUndefined();
  await me.reload();
  await expect(me.locator("#visit-login")).toBeVisible();
});
