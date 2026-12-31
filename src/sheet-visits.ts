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
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 18000);
  try {
    const r = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: controller.signal,
      keepalive,
    });
    if (!r.ok) throw r.status;
    const value = await r.json();
    if (value?.status !== 200) throw value?.status || 503;
    return value;
  } finally {
    clearTimeout(timeout);
  }
}
const preference = "mlw-visits-v1";
function allowed() {
  try {
    // Consent for the game audience is handled outside the site. Respect
    // explicit revocations, including the older browser preference.
    const choice = localStorage.getItem(preference);
    return choice === null
      ? localStorage.getItem("mlw-monitor-v1") !== "no"
      : choice === "yes";
  } catch {
    return false;
  }
}
export function sharing() {
  document.title = "مشاركة الزيارات · عالمي الصغير";
  document.body.innerHTML =
    '<main id="mlw-me"><section><form class="glass"><h2>مشاركة الزيارات</h2><p>يمكن لصاحب اللعبة رؤية وقت دخولك وآخر نشاط وآخر اتصال ومدة الجلسة ومعلومات الجهاز والمتصفح. يُحفظ السجل مشفّرًا في Google Sheets.</p><label><input style="display:inline;width:auto" type="checkbox"> أوافق على مشاركة زياراتي</label><button>حفظ وفتح اللعبة</button></form></section></main>';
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

let startedRecording = false;
export async function recordVisit(password: string) {
  if (!sheets || startedRecording || !allowed() || window.top !== window.self)
    return;
  startedRecording = true;
  const started = Date.now();
  let closed = false;
  window.addEventListener("storage", (e) => {
    if (e.key === preference && e.newValue === "no") closed = true;
  });
  const [bits, info] = await Promise.all([
    derive(password, "writer"),
    device(),
  ]);
  password = "";
  if (closed || !allowed()) return;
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
  let seq = 0,
    activity = started;
  async function send(n: number, at: number, hidden: boolean, end: boolean) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = enc.encode(
      JSON.stringify({
        ...info,
        started,
        activity: Math.min(activity, at),
        seen: at,
        end,
        hidden,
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
    if (n === seq && allowed())
      await post({ action: "write", id, seq: n, at, c, mac }, end || hidden);
  }
  // A tab keeps one id across retries, backgrounding and back/forward cache.
  // The script accepts only increasing sequence numbers for that id.
  let timer = 0,
    failures = 0,
    suspended = false;
  let previousHidden: boolean | undefined;
  const heartbeat = 45000;
  function pause() {
    clearTimeout(timer);
    previousHidden = undefined;
  }
  function beat(end = false, force = false) {
    if (closed) return;
    const hidden = suspended || document.hidden;
    if (end) closed = true;
    if (!allowed()) {
      // Never include a disabled interval in an old tab's duration.
      // Saving a new opt-in opens a fresh authenticated game.
      closed = true;
      ++seq;
      pause();
      return;
    }
    if (!navigator.onLine) {
      pause();
      return;
    }
    if (!end && !force && hidden === previousHidden) return;
    clearTimeout(timer);
    previousHidden = hidden;
    const n = ++seq;
    const at = Math.max(started, Date.now());
    void send(n, at, hidden, end).then(
      () => {
        if (n !== seq) return;
        failures = 0;
        schedule(Math.max(1000, heartbeat - (Date.now() - at)));
      },
      () => {
        if (n !== seq) return;
        if (!failures) console.warn("تعذّر تحديث سجل الزيارات.");
        schedule([5000, 15000, heartbeat][Math.min(2, failures++)]);
      },
    );
  }
  function schedule(delay: number) {
    if (
      !closed &&
      !suspended &&
      !document.hidden &&
      navigator.onLine &&
      allowed()
    )
      timer = window.setTimeout(() => beat(false, true), delay);
  }
  // Only retain a time, never input values or coordinates.
  function active(event: Event) {
    if (event.isTrusted && !closed && !suspended && !document.hidden)
      activity = Math.max(started, Date.now());
  }
  window.addEventListener("pointerdown", active, true);
  window.addEventListener("keydown", active, true);
  window.addEventListener("offline", pause);
  window.addEventListener("online", () => beat());
  document.addEventListener("visibilitychange", () => beat());
  window.addEventListener("pagehide", (e) => {
    suspended = true;
    beat(!e.persisted);
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      suspended = false;
      beat();
    }
  });
  window.addEventListener("storage", (e) => {
    if (closed) {
      ++seq;
      pause();
    } else if (!e.key || e.key === preference || e.key === "mlw-monitor-v1")
      beat();
  });
  beat();
}

type DeviceSession = {
  key: CryptoKey;
  iv: Uint8Array<ArrayBuffer>;
  box: ArrayBuffer;
};
// Store only an encrypted session and a non-exportable browser key.
// Google still validates the token on every read, including after restore.
function deviceSession(value?: DeviceSession | null) {
  return new Promise<DeviceSession | undefined>((resolve, reject) => {
    const open = indexedDB.open("birthday-private-visits", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("session");
    open.onerror = open.onblocked = () => reject(Error());
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(
        "session",
        value === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("session");
      const read = value === undefined ? store.get("owner") : undefined;
      if (value === null) store.delete("owner");
      else if (value) store.put(value, "owner");
      tx.oncomplete = () => resolve(read?.result);
      tx.onabort = () => reject(Error());
      db.close();
    };
  });
}

export function sheetReader() {
  let key: CryptoKey | undefined;
  return {
    forget: () => deviceSession(null),
    async restore() {
      const saved = await deviceSession();
      if (!saved) return;
      const raw = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: saved.iv },
        saved.key,
        saved.box,
      );
      const { token, expires, secret } = JSON.parse(
        new TextDecoder().decode(raw),
      );
      if (!/^[a-f0-9]{64}$/.test(token) || !(expires > Date.now())) {
        await deviceSession(null);
        return;
      }
      key = await crypto.subtle.importKey(
        "raw",
        bytes(secret),
        "AES-GCM",
        false,
        ["decrypt"],
      );
      return { token, expires };
    },
    clear() {
      key = undefined;
    },
    async request(action: string, data: object | undefined, token: string) {
      if (action === "login") {
        const { name, password, code, trust } = data as Record<string, string>;
        const bits = await derive(password, "reader");
        const result = await post({
          action,
          name,
          trust: trust === "on",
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
        let trusted = false;
        if (
          trust === "on" &&
          Number.isSafeInteger(result.expires) &&
          result.expires > Date.now()
        ) {
          try {
            const local = await crypto.subtle.generateKey(
              { name: "AES-GCM", length: 256 },
              false,
              ["encrypt", "decrypt"],
            );
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const box = await crypto.subtle.encrypt(
              { name: "AES-GCM", iv },
              local,
              enc.encode(
                JSON.stringify({
                  token: result.token,
                  expires: result.expires,
                  secret: btoa(String.fromCharCode(...new Uint8Array(raw))),
                }),
              ),
            );
            await deviceSession({ key: local, iv, box });
            trusted = true;
          } catch {
            console.warn("تعذّر تذكّر هذا المتصفح.");
          }
        }
        return { token: result.token, trusted, expires: result.expires };
      }
      if (action === "remove")
        return post({ action, token, id: (data as { id: string }).id });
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
            (v.activity !== undefined &&
              (!Number.isSafeInteger(v.activity) ||
                v.activity < v.started ||
                v.activity > v.seen)) ||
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
            id: row.id,
            type: v.type,
            model: v.model,
            os: v.os,
            browser: v.browser,
            started: new Date(v.started).toISOString(),
            seen,
            activity:
              v.activity === undefined
                ? undefined
                : new Date(v.activity).toISOString(),
            ended: v.end || stale ? seen : null,
            reason: stale && !v.end ? "timeout" : null,
            status:
              v.end || stale
                ? "offline"
                : v.hidden
                  ? "background"
                  : now - v.seen > 90000
                    ? "uncertain"
                    : v.activity !== undefined && now - v.activity > 120000
                      ? "idle"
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
