import { device } from "./backend/device";
import { endpoint as gameAccess } from "./access";

const endpoint = import.meta.env.VITE_VISITS_URL as string | undefined;
export const sheets =
  !!endpoint &&
  endpoint !== gameAccess &&
  /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(
    endpoint,
  ) &&
  location.protocol !== "file:";
const enc = new TextEncoder();
const hex = (v: ArrayBuffer) =>
  Array.from(new Uint8Array(v), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(password: string, role: "writer" | "reader") {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode("mlw-visits-" + role + "-v1"),
      iterations: role === "reader" ? 600000 : 300000,
      hash: "SHA-256",
    },
    base,
    512,
  );
}
async function post(body: object, keepalive = false) {
  if (!sheets || !endpoint) throw Error();
  const r = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
    keepalive,
  });
  if (!r.ok) throw r.status;
  const value = await r.json();
  if (value?.status !== 200) throw value?.status || 503;
  return value;
}
const preference = "mlw-visits-v1";
function allowed() {
  try {
    return localStorage.getItem(preference) === "yes";
  } catch {
    return false;
  }
}
export function sharing() {
  document.title = "مشاركة الزيارات · عالمي الصغير";
  document.body.innerHTML =
    '<main id="mlw-me"><section><form class="glass"><h2>مشاركة الزيارات</h2><p>يمكن لصاحب اللعبة رؤية وقت دخولك وآخر اتصال ومدة الجلسة ومعلومات الجهاز والمتصفح. يُحفظ السجل مشفّرًا في Google Sheets.</p><label><input style="display:inline;width:auto" type="checkbox"> أوافق على مشاركة زياراتي</label><button>حفظ وفتح اللعبة</button></form></section></main>';
  const form = document.querySelector("form")!;
  const note = document.createElement("p");
  note.setAttribute("role", "status");
  form.append(note);
  if (!sheets)
    note.textContent =
      "خدمة الزيارات غير متاحة في هذه النسخة. يمكنك حفظ اختيارك على هذا الجهاز.";
  const box = form.querySelector("input")!;
  box.checked = allowed();
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(preference, box.checked ? "yes" : "no");
    } catch {
      note.textContent =
        "تعذّر حفظ اختيارك. تأكّد من السماح بتخزين بيانات الموقع.";
      return;
    }
    const home = new URL(location.href);
    home.searchParams.delete("sharing");
    location.replace(home.href);
  };
}

export async function recordVisit(password: string) {
  if (!sheets || !allowed() || window.top !== window.self) return;
  const [bits, info] = await Promise.all([
    derive(password, "writer"),
    device(),
  ]);
  password = "";
  const aes = await crypto.subtle.importKey(
    "raw",
    bits.slice(0, 32),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const sign = await crypto.subtle.importKey(
    "raw",
    bits.slice(32),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const id = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
  const started = Date.now();
  let seq = 0;
  async function send(end = false) {
    if (!allowed()) return;
    const at = Date.now(),
      n = ++seq;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = enc.encode(
      JSON.stringify({
        ...info,
        started,
        seen: at,
        end,
        hidden: document.hidden,
      }),
    );
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: enc.encode(id + "." + n) },
      aes,
      data,
    );
    const c = btoa(String.fromCharCode(...iv, ...new Uint8Array(encrypted)));
    const mac = hex(
      await crypto.subtle.sign(
        "HMAC",
        sign,
        enc.encode([id, n, at, c].join(".")),
      ),
    );
    if (allowed())
      await post(
        { action: "write", id, seq: n, at, c, mac },
        end || document.hidden,
      );
  }
  const beat = (end = false) =>
    void send(end).catch(() => console.warn("تعذّر تحديث سجل الزيارات."));
  beat();
  setInterval(() => {
    if (!document.hidden) beat();
  }, 60000);
  document.addEventListener("visibilitychange", () => beat());
  window.addEventListener("pagehide", (e) => beat(!e.persisted));
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) beat();
  });
}

export function sheetReader() {
  let key: CryptoKey | undefined;
  return {
    clear() {
      key = undefined;
    },
    async request(action: string, data: object | undefined, token: string) {
      if (action === "login") {
        const { name, password, code } = data as Record<string, string>;
        const bits = await derive(password, "reader");
        const result = await post({
          action,
          name,
          code,
          proof: hex(bits.slice(32)),
        });
        if (
          typeof result.token !== "string" ||
          !/^[a-f0-9]{64}$/.test(result.token) ||
          typeof result.wrapped !== "string" ||
          result.wrapped.length !== 80
        )
          throw Error();
        const wrap = await crypto.subtle.importKey(
          "raw",
          bits.slice(0, 32),
          "AES-GCM",
          false,
          ["decrypt"],
        );
        const blob = bytes(result.wrapped);
        const raw = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: blob.slice(0, 12) },
          wrap,
          blob.slice(12),
        );
        key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
          "decrypt",
        ]);
        return { token: result.token };
      }
      const result = await post({ action, token }, action === "logout");
      if (action === "logout") return result;
      const reader = key,
        now = Date.parse(result.now);
      if (
        !reader ||
        !Number.isFinite(now) ||
        !Array.isArray(result.rows) ||
        result.rows.length > 50
      )
        throw Error();
      const rows = await Promise.allSettled(
        result.rows.map(async (row: { id: string; seq: number; c: string }) => {
          if (
            typeof row.id !== "string" ||
            !/^[a-f0-9]{32}$/.test(row.id) ||
            !Number.isSafeInteger(row.seq) ||
            row.seq < 1 ||
            typeof row.c !== "string" ||
            row.c.length > 4098
          )
            throw Error();
          const blob = bytes(row.c);
          const raw = await crypto.subtle.decrypt(
            {
              name: "AES-GCM",
              iv: blob.slice(0, 12),
              additionalData: enc.encode(row.id + "." + row.seq),
            },
            reader,
            blob.slice(12),
          );
          const v = JSON.parse(new TextDecoder().decode(raw));
          if (
            !Number.isSafeInteger(v.started) ||
            !Number.isSafeInteger(v.seen) ||
            v.seen < v.started ||
            typeof v.end !== "boolean" ||
            typeof v.hidden !== "boolean" ||
            ![v.model, v.os, v.browser, v.type].every(
              (x) => typeof x === "string" && x.length <= 120,
            )
          )
            throw Error();
          const stale = now - v.seen > 135000;
          const seen = new Date(v.seen).toISOString();
          return {
            type: v.type,
            model: v.model,
            os: v.os,
            browser: v.browser,
            started: new Date(v.started).toISOString(),
            seen,
            ended: v.end || stale ? seen : null,
            reason: stale && !v.end ? "timeout" : null,
            status:
              v.end || stale
                ? "offline"
                : v.hidden
                  ? "background"
                  : now - v.seen > 90000
                    ? "uncertain"
                    : "online",
          };
        }),
      );
      const visits = rows.flatMap((row) =>
        row.status === "fulfilled" ? [row.value] : [],
      );
      return {
        unreadable: rows.length - visits.length,
        now: result.now,
        visits: visits.sort(
          (a, b) => Date.parse(b.started) - Date.parse(a.started),
        ),
      };
    },
  };
}
