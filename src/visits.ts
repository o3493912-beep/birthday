import "./visits.css";
import { sheets, sheetReader } from "./sheet-visits";

type Visit = {
  id?: string;
  started: string;
  ended: string | null;
  seen: string;
  activity?: string;
  reason: string | null;
  type: string;
  model: string;
  os: string;
  browser: string;
  status: "online" | "idle" | "background" | "offline" | "uncertain";
};
const states = {
  online: "متصل الآن",
  idle: "خامل",
  background: "في الخلفية",
  offline: "انتهت الجلسة",
  uncertain: "الاتصال غير مؤكد",
};
function duration(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function showVisits() {
  const base = import.meta.env.VITE_MONITOR_URL as string | undefined;
  const ready =
    !!base &&
    location.protocol !== "file:" &&
    window.self === window.top &&
    (/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(base) ||
      (/^http:\/\/127\.0\.0\.1:\d+$/.test(base) &&
        location.hostname === "127.0.0.1"));
  document.title = "سجلّ الزيارات · عالمي الصغير";
  const home = new URL(location.href);
  home.searchParams.delete("me");
  document.body.innerHTML = `<main id="mlw-me">
   <div class="leaves" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => '<i style="--i:' + i + '"></i>').join("")}</div>
   <section>
     <header><span>عالمي الصغير</span><h1>سجلّ الزيارات</h1></header>
     <form method="post" class="glass" id="visit-login" autocomplete="on">
       <h2>دخول الإدارة</h2>
       <label>اسم المستخدم<input dir="ltr" autocomplete="username" required maxlength="32" name="name"></label>
       <label>كلمة سرّ الإدارة<input dir="ltr" autocomplete="current-password" type="password" required maxlength="255" name="password"></label>
       <label>رمز التحقّق<input dir="ltr" autocomplete="one-time-code" inputmode="numeric" required pattern="[0-9]{6}" maxlength="6" name="code" placeholder="••••••"></label>
       <button type="submit">فتح السجلّ</button>
     </form>
     <div id="visit-panel" class="glass" hidden>
       <div class="summary"><strong></strong><button class="quiet" id="leave">قفل وخروج</button></div>
       <div id="visits" tabindex="0" aria-label="آخر الزيارات"></div>
       <footer><small id="updated"></small><small id="dailyAverage"></small></footer>
     </div>
     <p role="status"></p><a>العودة إلى اللعبة</a>
   </section>
 </main>`;
  const root = document.getElementById("mlw-me")!;
  root.querySelector("a")!.href = home.href;
  const note = root.querySelector("p")!,
    form = root.querySelector("form")!,
    btn = form.querySelector("button")!;
  const panel = document.getElementById("visit-panel")!,
    list = document.getElementById("visits")!;
  const reader = sheets && window.self === window.top ? sheetReader() : null;
  if (reader) {
    const name = form.querySelector<HTMLInputElement>("[name=name]")!;
    name.value = name.defaultValue = "owner";
    name.parentElement!.style.display = "none";
    btn.insertAdjacentHTML(
      "beforebegin",
      '<label><input type="checkbox" name="trust" style="width:auto;display:inline"> تذكّرني على جهازي الخاص لمدة 30 يومًا</label>',
    );
  }
  if (!ready && !reader) {
    form.hidden = true;
    note.textContent =
      "سجلّ الزيارات يحتاج إلى خادم الإدارة. افتح الرابط من نسخة اللعبة المتصلة بالخادم.";
    return;
  }
  const time = new Intl.DateTimeFormat("ar-LB-u-nu-latn", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const day = new Intl.DateTimeFormat("ar-LB-u-nu-latn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  function render(data: { now: string; visits: Visit[] }) {
    const scroll = list.scrollTop;
    const now = Date.parse(data.now);
    const count = data.visits.filter((v) => v.status === "online").length;
    panel.querySelector("strong")!.textContent =
      "آخر الزيارات" + (count ? " · نشط الآن " + count : "");
    const groups = new Map<string, { rows: HTMLElement[]; total: number }>();
    const previous = new Map(
      Array.from(list.querySelectorAll("details"), (el) => [
        el.dataset.day,
        el.open,
      ]),
    );
    data.visits.forEach((v) => {
      const row = document.createElement("article");
      const start = new Date(v.started);
      const end =
        v.ended || v.status === "uncertain" || v.status === "background"
          ? new Date(v.ended || v.seen)
          : null;
      const device = [
        v.model ||
          (
            { phone: "هاتف", tablet: "جهاز لوحي", desktop: "حاسوب" } as Record<
              string,
              string
            >
          )[v.type],
        v.os,
      ]
        .filter(Boolean)
        .join(" · ");
      const title = document.createElement("h3");
      title.textContent = day.format(start);
      const status = document.createElement("span");
      status.textContent =
        v.reason === "timeout"
          ? "انتهت الجلسة · وقت الانتهاء تقديري"
          : states[v.status];
      if (v.status === "online") status.className = "active";
      title.append(status);
      const seen = new Date(v.seen);
      const times = document.createElement("div");
      times.className = "visit-times";
      function field(label: string, value: string) {
        const item = document.createElement("div");
        const caption = document.createElement("small");
        caption.textContent = label;
        const text = document.createElement("bdi");
        text.textContent = value;
        item.append(caption, text);
        return item;
      }
      times.append(
        field("الدخول", time.format(start)),
        field(
          "آخر اتصال",
          time.format(seen) +
            (day.format(start) === day.format(seen)
              ? ""
              : " · " + day.format(seen)),
        ),
        field("المدة", duration((end?.getTime() ?? now) - start.getTime())),
      );
      row.append(
        title,
        times,
        field("الجهاز", device || "غير معروف"),
        field("المتصفح", v.browser || "غير معروف"),
      );
      if (v.activity) {
        const last = new Date(v.activity);
        const hint = document.createElement("small");
        hint.textContent =
          "آخر نشاط " +
          time.format(last) +
          (day.format(start) === day.format(last)
            ? ""
            : " · " + day.format(last));
        row.append(hint);
      }
      if (reader && v.id) {
        const remove = document.createElement("button");
        remove.className = "quiet";
        remove.textContent = "حذف الزيارة";
        remove.onclick = async () => {
          if (busy) {
            note.textContent = "جارٍ تحديث السجلّ، حاولي مجددًا بعد لحظات.";
            return;
          }
          if (!token || !confirm("حذف هذه الزيارة فقط؟ لا يمكن التراجع."))
            return;
          const current = version;
          busy = true;
          remove.disabled = true;
          try {
            await request("remove", { id: v.id });
            if (current === version) row.remove();
          } catch (e) {
            if (current === version) {
              if (e === 401) lock("انتهت الجلسة.");
              else
                note.textContent =
                  "تعذّر حذف الزيارة. تحقّق من الاتصال وإصدار خدمة السجلّ.";
            }
            return;
          } finally {
            busy = false;
            remove.disabled = false;
          }
          await refresh();
        };
        row.append(remove);
      }
      const label = day.format(start);
      const group = groups.get(label) ?? {
        rows: [] as HTMLElement[],
        total: 0,
      };
      group.rows.push(row);
      group.total += Math.max(0, (end?.getTime() ?? now) - start.getTime());
      groups.set(label, group);
    });
    let total = 0;
    const rows = Array.from(groups, ([label, group], i) => {
      total += group.total;
      const section = document.createElement("details");
      section.dataset.day = label;
      section.open = previous.get(label) ?? i === 0;
      const summary = document.createElement("summary");
      summary.textContent = label;
      const meta = document.createElement("small");
      meta.textContent =
        "عدد الزيارات " +
        group.rows.length +
        " · مجموع الجلسات " +
        duration(group.total);
      summary.append(meta);
      section.append(summary, ...group.rows);
      return section;
    });
    document.getElementById("dailyAverage")!.textContent = groups.size
      ? "متوسط الأيام المعروضة " + duration(total / groups.size)
      : "";
    list.replaceChildren(...rows);
    if (!rows.length) list.textContent = "لا توجد زيارات مسجّلة بعد.";
    list.scrollTop = scroll;
    document.getElementById("updated")!.textContent =
      "آخر تحديث " + time.format(now);
  }
  let trusted = false,
    token = "",
    expiry = 0,
    busy = false,
    version = 0;
  async function request(path: string, data?: object, key = token) {
    if (reader) return reader.request(path, data, key);
    const res = await fetch(base + "/me/" + path, {
      method: data ? "POST" : "GET",
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(10000),
      headers: {
        "X-MLW-Admin": "1",
        ...(data ? { "Content-Type": "application/json" } : {}),
        ...(key ? { Authorization: "Bearer " + key } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    if (!res.ok) throw res.status;
    return res.json();
  }
  function lock(message = "") {
    trusted = false;
    reader?.clear();
    clearTimeout(expiry);
    token = "";
    version++;
    form.reset();
    form.hidden = false;
    btn.disabled = false;
    panel.hidden = true;
    list.replaceChildren();
    document.getElementById("dailyAverage")!.textContent = "";
    note.textContent = message;
    panel.querySelector("strong")!.textContent = "";
    document.getElementById("updated")!.textContent = "";
  }
  async function refresh() {
    if (!token || busy || document.hidden) return;
    busy = true;
    const current = version;
    try {
      const result = await request("visits");
      if (current !== version) return;
      render(result);
      note.textContent = result.unreadable
        ? "تعذّر فك تشفير بعض الزيارات. عددها " + result.unreadable
        : "";
    } catch (e) {
      if (current !== version) return;
      if (e === 401 || e === 403) {
        lock("انتهت الجلسة. سجّل الدخول من جديد.");
      } else note.textContent = "تعذّر تحديث السجلّ. سنحاول مجددًا.";
    } finally {
      busy = false;
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const current = version;
    const data = Object.fromEntries(new FormData(form));
    form.reset();
    btn.disabled = true;
    note.textContent = "جارٍ التحقّق…";
    try {
      const result = await request("login", data);
      if (current !== version) return;
      if (!/^[0-9a-f]{64}$/.test(result.token)) throw Error();
      token = result.token;
      trusted = !!reader && result.trusted === true;
      if (!trusted)
        expiry = window.setTimeout(
          () => lock("انتهت الجلسة. سجّل الدخول من جديد."),
          900000,
        );
      form.hidden = true;
      panel.hidden = false;
      note.textContent = "";
      await refresh();
      if (current === version && data.trust && !trusted)
        note.textContent = "تعذّر تذكّر هذا المتصفح. الجلسة مؤقتة.";
    } catch (error) {
      if (current === version)
        lock(
          error === 401
            ? "تحقّق من بيانات الدخول واستخدم رمزًا جديدًا."
            : error === 429
              ? "محاولات كثيرة. انتظر دقيقة."
              : "تعذّر الاتصال بخادم الإدارة.",
        );
    }
  };
  document.getElementById("leave")!.onclick = async () => {
    const old = token;
    const forget = trusted && reader ? reader.forget() : undefined;
    lock();
    const current = version;
    try {
      await Promise.all([forget, request("logout", {}, old)]);
    } catch {
      if (current === version)
        note.textContent =
          "تعذّر تأكيد الخروج الكامل. تحقّق من الاتصال وأعد المحاولة.";
    }
  };
  window.addEventListener("pagehide", () => {
    const old = token;
    const keep = trusted;
    lock();
    if (reader && old && !keep)
      void reader.request("logout", {}, old).catch(() => {
        console.warn("تعذّر تأكيد إغلاق جلسة السجلّ.");
      });
  });
  async function resume() {
    if (!reader || token || btn.disabled) return;
    const current = version;
    form.hidden = true;
    try {
      const saved = await reader.restore();
      if (!saved || version !== current) return;
      trusted = true;
      token = saved.token;
      panel.hidden = false;
      await refresh();
    } catch {
      note.textContent = "تعذّر استعادة الجلسة على هذا الجهاز.";
    } finally {
      if (!token) form.hidden = false;
    }
  }
  void resume();
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) void resume();
  });
  window.setInterval(refresh, 10000);
  document.addEventListener("visibilitychange", refresh);
}
