import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { TOTP, Secret } from "otpauth";
import { chromium, expect } from "@playwright/test";
import { startPair } from "./pair.mjs";
import { returning } from "../tests/legacy.mjs";
delete process.env.DATABASE_URL;
const origin = "http://127.0.0.1:5274",
  game = "http://127.0.0.1:5271";
process.env.NODE_ENV = "test";
process.env.ADMIN_ORIGIN = origin;
process.env.GAME_ORIGINS = game;
process.env.VITE_MONITOR_URL = origin;
await mkdir("test-results-console", { recursive: true });
const dir = (process.env.MLW_DATA = await mkdtemp(
  resolve("test-results-console", "browser-"),
));
const { database } = await import("./db.mjs");
const { credentials } = await import("./setup.mjs");
test(
  "touch game → live admin → currency and gift → reload and concurrent tabs",
  { timeout: 110000 },
  async (t) => {
    const password = randomBytes(24).toString("hex"),
      otp = new TOTP({ secret: new Secret({ size: 20 }) });
    await writeFile(
      resolve(dir, "owner.json"),
      JSON.stringify(
        credentials("owner", "owner", password, otp.secret.base32),
      ),
    );
    const db = await database();
    const pair = await startPair({
      adminPort: 5274,
      gamePort: 5271,
      connect: async () => db,
    });
    t.after(pair.stop);
    const browser = await chromium.launch({
      channel: process.env.CI ? undefined : "msedge",
      args: ["--enable-unsafe-swiftshader"],
    });
    t.after(() => browser.close());
    const errors = [];
    const admin = await browser.newPage({
      viewport: { width: 412, height: 915 },
      isMobile: true,
      hasTouch: true,
    });
    admin.setDefaultTimeout(8000);
    admin.on("pageerror", (e) => errors.push(e.message));
    await admin.goto(origin);
    const shot = async (name) =>
      admin.screenshot({
        path: resolve("test-results-console", name + ".png"),
      });
    await shot("login");
    await admin.fill("[name=name]", "owner");
    await admin.fill("[name=password]", password);
    await admin.fill("[name=code]", otp.generate());
    await admin.tap("#login button");
    await admin.locator("#console").waitFor();
    await expect(admin.locator("#content")).toContainText("لا توجد");
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    const tap = (k) =>
      page
        .locator('[data-do="' + k + '"]:visible')
        .first()
        .tap({ timeout: 8000 });
    await returning({ page });
    page.on("pageerror", (e) => errors.push(e.message));
    const bodies = [];
    page.on("request", (r) => {
      if (r.url() === origin + "/track" && r.method() === "POST")
        bodies.push(r.postData());
    });
    await page.goto(game + "/birthday/");
    await page.waitForSelector("#player");
    await expect.poll(() => bodies.length).toBeGreaterThan(0);
    await expect(page.locator('[data-do^="privacy"]')).toHaveCount(0);
    await tap("gear");
    await expect(page.locator('[data-do="lock"]')).toBeVisible();
    await expect(page.locator('[data-do^="privacy"]')).toHaveCount(0);
    await tap("close");
    await tap("bag");
    await tap("bag:2");
    await tap("ingredients");
    await tap("buy:Milk");
    await tap("close");
    const state = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("my-little-world:1")),
      );
    assert.equal((await state()).money, 22);
    await expect(admin.locator("#content")).toContainText("شراء", {
      timeout: 13000,
    });
    assert.ok(
      bodies.every(
        (b) =>
          !b.includes("sk_pw") &&
          !b.includes('"pw"') &&
          !b.includes("password"),
      ),
    );
    await shot("overview");
    // A saved player password and the old site's role flag cannot grant admin access.
    const readerOTP = new TOTP({ secret: new Secret({ size: 20 }) });
    await writeFile(
      resolve(dir, "reader.json"),
      JSON.stringify(
        credentials("reader", "viewer", password, readerOTP.secret.base32),
      ),
    );
    const visits = await context.newPage();
    visits.on("pageerror", (e) => errors.push(e.message));
    const unexpected = [];
    visits.on("request", (r) => {
      if (r.url().includes("script.google.com") || r.url().endsWith("/track"))
        unexpected.push(r.method());
    });
    await visits.addInitScript(() => localStorage.setItem("role2", "m"));
    const before = await state();
    await visits.goto(game + "/birthday/?me");
    await expect(visits.locator("#visit-login")).toBeVisible();
    await expect(visits.locator("#player, #lock, #visits article")).toHaveCount(
      0,
    );
    await visits.screenshot({
      path: resolve("test-results-console", "me-login.png"),
    });
    const loginMini = async (pass) => {
      await visits.fill("[name=name]", "reader");
      await visits.fill("[name=password]", pass);
      await visits.fill("[name=code]", readerOTP.generate());
      await visits.tap("#visit-login button");
    };
    await loginMini("invalid");
    await expect(visits.locator("[role=status]")).toContainText(
      "بيانات الدخول",
    );
    await loginMini(password);
    await expect(visits.locator("#visits article")).toHaveCount(1);
    const entry = visits.locator("#visits article");
    await expect(entry.locator("small")).toHaveText([
      "الدخول",
      "آخر اتصال",
      "المدة",
      "الجهاز",
      "المتصفح",
    ]);
    await expect(entry.locator("bdi")).toHaveText([
      /\d+:\d+:\d+/,
      /\d+:\d+:\d+/,
      /\d+:\d+:\d+/,
      /\S+/,
      /\S+/,
    ]);
    const updated = await visits.locator("#updated").textContent();
    await expect(visits.locator("#updated")).not.toHaveText(updated, {
      timeout: 16000,
    });
    await visits.screenshot({
      path: resolve("test-results-console", "me-visits.png"),
    });
    assert.equal(
      await visits.evaluate(() => document.documentElement.scrollWidth),
      390,
    );
    assert.equal((await state()).money, before.money);
    assert.deepEqual((await state()).bag, before.bag);
    assert.deepEqual(unexpected, []);
    const logout = visits.waitForResponse(
      (r) =>
        r.url() === origin + "/me/logout" && r.request().method() === "POST",
    );
    await visits.tap("#leave");
    assert.equal((await logout).status(), 200);
    await expect(visits.locator("#visit-login")).toBeVisible();
    await expect(visits.locator("#visits article")).toHaveCount(0);
    await visits.close();
    await admin.tap("[data-view=players]");
    await admin.locator("#content [data-id]").first().tap();
    await expect(admin.locator("#heading")).toHaveText("ملف المتصفّح");
    await shot("profile");
    await admin.tap("nav [data-view=events]");
    await admin.selectOption("#category", "purchases");
    await expect(admin.locator("#content")).toContainText("شراء");
    await expect(admin.locator("#content")).toContainText("حليب");
    await page.context().setOffline(true);
    await tap("bag");
    await tap("bag:2");
    await tap("ingredients");
    await tap("buy:Egg");
    await tap("close");
    assert.equal((await state()).money, 20);
    await page.waitForTimeout(2200);
    assert.equal(
      (
        await db.query(
          "select count(*)::int n from mlw.events where kind='buy:Egg'",
        )
      ).rows[0].n,
      0,
    );
    await page.context().setOffline(false);
    await expect
      .poll(
        async () =>
          (
            await db.query(
              "select count(*)::int n from mlw.events where kind='buy:Egg'",
            )
          ).rows[0].n,
        { timeout: 9000 },
      )
      .toBe(1);
    await admin.tap("nav [data-view=tools]");
    await admin.locator("#tools").waitFor();
    admin.on("dialog", (d) => d.accept());
    const submit = async (op, amount) => {
      await admin.selectOption("[name=operation]", op);
      await admin.fill("[name=amount]", String(amount));
      await admin.fill("[name=note]", "مكافأة");
      await admin.tap("#tools button");
      await expect(admin.locator("#tools input[name=note]")).toHaveValue("");
    };
    await submit("money", 9);
    await submit("crystals", 4);
    await submit("gift", 2);
    await shot("tools");
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect
      .poll(async () => (await state()).money, { timeout: 11000 })
      .toBe(29);
    await expect
      .poll(async () => (await state()).bag.Strawberry, { timeout: 11000 })
      .toBe(2);
    await expect
      .poll(async () => (await state()).crystals, { timeout: 11000 })
      .toBe(4);
    await page.reload();
    await page.waitForSelector("#player");
    await tap("bag");
    await tap("close");
    await page.waitForTimeout(2800);
    assert.equal((await state()).money, 29);
    assert.equal((await state()).bag.Strawberry, 2);
    assert.equal(
      (await db.query("select count(*)::int n from mlw.sessions")).rows[0].n,
      1,
    );
    const second = await context.newPage();
    await returning({ page: second });
    await second.goto(game + "/birthday/");
    await second.waitForSelector("#player");
    await admin.tap("[data-view=overview]");
    await expect(admin.locator("#content")).toContainText("متزامنة 2", {
      timeout: 14000,
    });
    for (const view of ["sessions", "events", "stats", "audit"]) {
      await admin.tap("nav [data-view=" + view + "]");
      await admin.waitForSelector("#content .panel");
      await shot(view);
      assert.equal(
        await admin.evaluate(() => document.documentElement.scrollWidth),
        412,
      );
    }
    await admin.setViewportSize({ width: 1300, height: 840 });
    await admin.tap("[data-view=overview]");
    await admin.waitForSelector("#content .panel");
    await shot("desktop");
    await admin.tap("#logout");
    await admin.waitForSelector("#gate");
    // Previous explicit refusals survive the removal of the consent dialog.
    const declined = await browser.newContext({ hasTouch: true });
    const guest = await declined.newPage();
    await returning({ page: guest });
    await guest.addInitScript(() =>
      localStorage.setItem("mlw-monitor-v1", "no"),
    );
    const reports = [];
    guest.on("request", (request) => {
      if (request.url() === origin + "/track") reports.push(request.method());
    });
    await guest.goto(game + "/birthday/");
    await guest.waitForSelector("#player");
    await guest.locator("#gear").tap();
    await expect(guest.locator('[data-do="lock"]')).toBeVisible();
    await expect(guest.locator('[data-do^="privacy"]')).toHaveCount(0);
    await guest.evaluate(() => window.dispatchEvent(new Event("online")));
    await guest.waitForTimeout(2000);
    assert.deepEqual(reports, []);
    await declined.close();
    assert.equal(
      (
        await db.query(
          "select count(*)::int n from mlw.commands where status='applied'",
        )
      ).rows[0].n,
      3,
    );
    assert.deepEqual(errors, []);
  },
);
