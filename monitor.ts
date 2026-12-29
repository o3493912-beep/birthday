import { device } from "./device";
import { s, save } from "../state";
import { hud } from "../ui";

const url =
  location.protocol === "file:" || import.meta.env.VITE_VISITS_URL
    ? ""
    : (import.meta.env.VITE_MONITOR_URL as string | undefined);
const configured =
  !!url && (/^https:\/\//.test(url) || /^http:\/\/127\.0\.0\.1:\d+$/.test(url));
const consent = "mlw-monitor-v1";
const channel = "mlw-tab-v1";
let resume = false;
let enabled = false,
  starting = false;
let db: IDBDatabase | undefined;
let token = "",
  tab = "",
  id = "",
  seq = 0,
  last = Date.now(),
  timer = 0,
  soon = 0,
  busy = false,
  stopped = false;
let info: Awaited<ReturnType<typeof device>>;
let previous: Record<string, unknown> = {};
type Receipt = { id: string; ok: boolean; before: number; after: number };
type Grant = {
  id: string;
  operation: "money" | "crystals" | "gift";
  amount: number;
  detail: string;
};
const profile = () => {
  const {
    day,
    time,
    money,
    xp,
    place,
    energy,
    hunger,
    crystals,
    look,
    owned,
    paints,
    annex,
    items,
    style,
    outfit,
    lamp,
    done,
    daily,
    bag,
    fridge,
    plots,
    business,
    garden,
    recipes,
    unlocked,
    achievements,
    wallpaper,
    floor,
    wallTone,
    mailDay,
    sleeping,
  } = s;
  return {
    day,
    time,
    money,
    xp,
    place,
    energy,
    hunger,
    crystals,
    look,
    owned,
    paints,
    annex,
    items,
    style,
    outfit,
    lamp,
    done,
    daily,
    bag,
    fridge,
    plots,
    business,
    garden,
    recipes,
    unlocked,
    achievements,
    wallpaper,
    floor,
    wallTone,
    mailDay,
    sleeping,
  };
};
const quiet = new Set(["energy", "time", "hunger"]);
export function activity(kind: string, force = false) {
  if (!enabled || !db || stopped) return;
  const changes: Record<string, unknown> = {};
  const next = profile();
  for (const [k, value] of Object.entries(next)) {
    if (quiet.has(k) || JSON.stringify(previous[k]) === JSON.stringify(value))
      continue;
    changes[k] = [previous[k], value];
  }
  previous = structuredClone(next);
  if (!force && !Object.keys(changes).length) return;
  const event = {
    kind: kind.slice(0, 120),
    id: crypto.randomUUID(),
    at: Date.now(),
    session: id,
    changes,
  };
  try {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").add(event);
    tx.oncomplete = () => schedule();
    tx.onabort = () => console.warn("تعذّر حفظ سجلّ النشاط على الجهاز");
  } catch {
    console.warn("تعذّر تسجيل النشاط. أعيدي تحميل الصفحة.");
  }
}
function schedule() {
  if (!soon)
    soon = window.setTimeout(() => {
      soon = 0;
      void sync();
    }, 1700);
}
function storage() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("mlw-observer", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("identity");
      request.result.createObjectStore("queue", { autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function identity() {
  return new Promise<string>((resolve, reject) => {
    const tx = db!.transaction("identity", "readwrite"),
      store = tx.objectStore("identity"),
      req = store.get("key");
    let value: string;
    req.onsuccess = () => {
      value =
        req.result ||
        Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
      if (!req.result) store.put(value, "key");
    };
    tx.oncomplete = () => resolve(value);
    tx.onabort = () => reject(tx.error);
  });
}
function batch() {
  return new Promise<{ keys: IDBValidKey[]; events: unknown[] }>(
    (resolve, reject) => {
      const tx = db!.transaction("queue"),
        store = tx.objectStore("queue");
      const keys = store.getAllKeys(undefined, 10),
        events = store.getAll(undefined, 10);
      tx.oncomplete = () => {
        const list: unknown[] = [];
        for (const record of events.result) {
          if (list.length && JSON.stringify([...list, record]).length > 24000)
            break;
          list.push(record);
        }
        resolve({ keys: keys.result.slice(0, list.length), events: list });
      };
      tx.onabort = () => reject(tx.error);
    },
  );
}
const receipts = new Map<string, Receipt>();
async function deliver(pending: Grant[]) {
  if (!pending.length || document.hidden) return;
  if (!navigator.locks) {
    console.warn("تحتاج الهدايا إلى متصفّح يدعم قفل التبويبات");
    return;
  }
  await navigator.locks.request("mlw-reward", () => {
    for (const g of pending) {
      if (!enabled || stopped) return;
      const old = s.grants?.[g.id];
      if (old) {
        receipts.set(g.id, { ...old, id: g.id });
        continue;
      }
      if (
        !["gift", "money", "crystals"].includes(g.operation) ||
        !Number.isSafeInteger(g.amount)
      )
        continue;
      const gift = g.operation === "gift",
        key = gift ? g.detail : g.operation;
      const wallet: Record<string, number> = gift
        ? s.bag
        : (s as unknown as Record<string, number>);
      const before = wallet[key] || 0,
        ok = before + g.amount >= 0,
        after = ok ? before + g.amount : before;
      const prior = wallet[key];
      wallet[key] = after;
      s.grants ??= {};
      s.grants[g.id] = { before, after, ok };
      if (!save()) {
        delete s.grants[g.id];
        if (prior === undefined) delete wallet[key];
        else wallet[key] = prior;
        break;
      }
      receipts.set(g.id, { id: g.id, before, after, ok });
      activity("admin:" + key, true);
      hud();
    }
    if (receipts.size) schedule();
  });
}
function newSession() {
  id = crypto.randomUUID();
  seq = 0;
}
function packet(end = "") {
  seq++;
  sessionStorage.setItem(channel, JSON.stringify({ tab, id, seq }));
  return {
    id,
    tab,
    seq,
    resume,
    device: info,
    hidden: document.hidden,
    idle: Math.min(86400000, Math.max(0, Date.now() - last)),
    profile: profile(),
    end,
    events: [] as unknown[],
    receipts: [...receipts.values()].slice(0, 20),
  };
}
async function post(payload: ReturnType<typeof packet>, closing = false) {
  const response = await fetch(url + "/track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(payload),
    keepalive: closing,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw Error("Unable to sync");
  return response.json();
}
async function sync() {
  if (!enabled || busy || stopped || !navigator.onLine) return;
  busy = true;
  try {
    const { keys, events } = await batch();
    if (stopped || !enabled) return;
    const payload = packet();
    payload.events = events;
    const data = await post(payload);
    if (stopped || !enabled || data.duplicate) return;
    if (data.paused) {
      stopped = true;
      clearInterval(timer);
      console.warn("أوقفت الإدارة مزامنة هذا المتصفّح");
      return;
    }
    if (data.restart) {
      resume = false;
      newSession();
      schedule();
      return;
    }
    resume = false;
    if (!data.installation || !Array.isArray(data.pending))
      throw Error("Missing acknowledgement");
    const queue = db!.transaction("queue", "readwrite").objectStore("queue");
    for (const key of keys) queue.delete(key);
    for (const r of payload.receipts) receipts.delete(r.id);
    if (keys.length) schedule();
    await deliver(data.pending);
  } catch {
    console.warn("تعذّر الاتصال بسجلّ النشاط. ستُعاد المحاولة تلقائيًا.");
  } finally {
    busy = false;
  }
}
export function finishTracking(end = "logout") {
  if (stopped) return;
  if (!enabled) {
    stopped = true;
    return;
  }
  stopped = true;
  clearInterval(timer);
  try {
    void post(packet(end), true).catch(() =>
      console.warn("لم يصل إشعار نهاية الجلسة"),
    );
  } catch {
    console.warn("تعذّر إنهاء الجلسة");
  }
}
async function start() {
  if (!configured || enabled || starting) return;
  starting = true;
  try {
    if (!allowed()) return;
    db = await storage();
    token = await identity();
    info = await device();
    if (stopped || !allowed()) return;
    const saved = sessionStorage.getItem(channel);
    const reload =
      (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type === "reload";
    const prev = reload && saved ? JSON.parse(saved) : null;
    tab = prev?.tab || crypto.randomUUID();
    newSession();
    if (prev) {
      id = prev.id;
      seq = prev.seq;
      resume = true;
    }
    previous = structuredClone(profile());
    enabled = true;
    for (const event of ["pointerdown", "keydown", "wheel", "pointermove"])
      window.addEventListener(
        event,
        (e) => {
          if (
            e.isTrusted &&
            (event !== "pointermove" || (e as PointerEvent).buttons)
          )
            last = Date.now();
        },
        { passive: true },
      );
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) last = Date.now();
      void sync();
    });
    window.addEventListener("online", () => void sync());
    window.addEventListener("pagehide", (e) => {
      if (!e.persisted) finishTracking("pagehide");
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) void sync();
    });
    window.addEventListener("storage", (e) => {
      if (e.key === consent && e.newValue !== "yes") finishTracking();
    });
    timer = window.setInterval(() => void sync(), 30000);
    void sync();
  } catch {
    console.warn("تعذّر تشغيل مزامنة النشاط. تقدّمكِ باقٍ على الجهاز.");
  } finally {
    starting = false;
  }
}
// The operator's loopback launcher starts automatically. Hosted builds
// continue to respect the browser's existing sharing choice.
function allowed() {
  const choice = localStorage.getItem(consent);
  const local =
    location.hostname === "127.0.0.1" && url?.startsWith("http://127.0.0.1:");
  return choice === "yes" || (choice === null && local);
}
export function initTracking() {
  void start();
}
