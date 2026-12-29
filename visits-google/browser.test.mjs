import test from "node:test";
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fixture } from "./fixture.mjs";
import { endpoint, example, rows } from "../tests/legacy.mjs";

test("Sheets: encrypted writes, consent, owner + OTP, refresh, logout", async (t) => {
  const f = await fixture();
  assert.equal(f.get().status, 405);
  assert.equal(f.post({ action: "visits", token: "0".repeat(64) }).status, 401);
  const game = "https://o3493912-beep.github.io/birthday/";
  const browser = await chromium.launch({
    channel: process.env.CI ? undefined : "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  t.after(() => browser.close());
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const sent = [],
    errors = [];
  const headers = { "Access-Control-Allow-Origin": "*" };
  context.on("page", (page) =>
    page.on("pageerror", (e) => errors.push(e.message)),
  );
  await context.route("**/*", async (route) => {
    const req = route.request(),
      url = req.url();
    if (url === endpoint && req.method() === "GET")
      return route.fulfill({ json: rows, headers });
    if (url === process.env.VITE_VISITS_URL && req.method() === "POST") {
      const packet = JSON.parse(req.postData());
      sent.push(packet);
      return route.fulfill({ json: f.post(packet), headers });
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
  await page.goto(game + "?sharing");
  const checkbox = page.getByRole("checkbox");
  await expect(checkbox).toBeVisible();
  await expect(checkbox).not.toBeChecked();
  await expect(page.locator("#player,#lock,#visit-login")).toHaveCount(0);
  await page.evaluate((p) => {
    localStorage.setItem("pw", p);
    localStorage.setItem("mlw-monitor-v1", "yes");
  }, example);
  await page.reload();
  await expect(checkbox).not.toBeChecked();
  assert.equal(sent.length, 0);
  await page.goto(game);
  await page.waitForSelector("#player");
  await page.waitForTimeout(1200);
  assert.equal(sent.length, 0);
  await page.goto(game + "?sharing");
  await checkbox.check();
  await page.tap("button");
  await page.waitForSelector("#player");
  await expect.poll(() => f.rows.length, { timeout: 10000 }).toBe(2);
  const first = sent[0];
  assert.equal(first.action, "write");
  assert.equal(f.post({ ...first, seq: 2 }).status, 403);
  assert.equal(f.post(first).status, 200);
  assert.equal(f.rows.length, 2);
  await page.tap('[data-do="shop"]');
  await page.tap('[data-do="buy:Milk"]');
  const money = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("my-little-world:1")).money,
    );
  assert.equal(await money(), 22);
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect.poll(() => f.rows[1][1]).toBeGreaterThan(1);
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
    await me.fill("[name=name]", "owner");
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
  await expect(me.locator("#visits article")).toContainText("المتصفح");
  const auth = sent.filter((x) => x.action === "login").at(-1);
  assert.equal(f.post(auth).status, 401);
  const read = sent.find((x) => x.action === "visits");
  assert.equal(f.post(read).rows.length, 1);
  f.rows.push(["s_corrupt", 1, "c_invalid"]);
  assert.equal(await money(), 22);
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await expect(me.locator("#visits article")).toContainText("انتهت الجلسة", {
    timeout: 16000,
  });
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
