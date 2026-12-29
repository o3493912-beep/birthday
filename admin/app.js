const $ = (id) => document.getElementById(id);
const sections = {
  overview: ["نظرة عامة", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  players: [
    "اللاعبون",
    "M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 4v8m-4-4h8",
  ],
  sessions: ["الأجهزة والجلسات", "M6 2h12v20H6zM11 18h2"],
  events: ["سجل النشاط", "M3 12h5l3-9 4 18 2-9h4"],
  stats: ["الإحصائيات", "M4 3v18h17M9 16v-5m5 5V5m5 11V9"],
  tools: [
    "الاقتصاد والهدايا",
    "M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8Q1 6 7 3Q10 2 12 8Q14 2 17 3Q23 6 12 8",
  ],
  audit: ["سجل الإدارة", "M12 2l9 4v5q0 7-9 11Q3 18 3 11V6zM8 11l3 3 5-5"],
};
const words = {
  online: "نشط الآن",
  idle: "خامل",
  background: "في الخلفية",
  uncertain: "اتصال غير مؤكد",
  offline: "غير متصل",
  timeout: "انقطاع · نهاية تقديرية",
  pagehide: "مغادرة الصفحة",
  logout: "خروج",
  reconnect: "إعادة اتصال",
  paused: "توقفت المشاركة",
  phone: "هاتف",
  desktop: "حاسوب",
  tablet: "جهاز لوحي",
  money: "Coins",
  crystals: "بلورات",
  gift: "هدية",
  rename: "تسمية",
  trust: "الثقة",
  pause: "المشاركة",
  login: "دخول",
  pending: "بانتظار الجهاز",
  rejected: "رُفض",
  applied: "تم التطبيق",
  admin: "الإدارة",
  visit: "تفاعل",
  order: "طلب",
  customer: "ضيف",
  serve: "تقديم",
  cook: "طهي",
  eat: "تناول",
  buy: "شراء",
  sell: "بيع",
  apply: "تطبيق",
  claim: "إنجاز",
  furn: "أثاث",
  move: "نقل",
  resell: "بيع أثاث",
  rotate: "تدوير",
  wear: "ارتداء",
  daily: "مهام اليوم",
  exchange: "استبدال",
  sleep: "نوم",
  morning: "صباح جديد",
  travel: "انتقال",
  unlock: "افتتاح",
  garden: "الحديقة",
  home: "المنزل",
  cafe: "المقهى",
  dessert: "الحلويات",
  boutique: "دار الأزياء",
  orchard: "البستان",
  annex: "غرفة الهوايات",
  craft: "المشغل",
  decor: "الأثاث",
  studio: "المرسم",
  biz: "عمل",
  Strawberry: "فراولة",
  Rose: "ورد",
  Tulip: "توليب",
  Honey: "عسل",
  "Berry seed": "بذور فراولة",
  Flour: "طحين",
  Milk: "حليب",
  Cupcake: "كب كيك",
  Cocoa: "كاكاو",
  Egg: "بيض",
  Sugar: "سكر",
  Carrot: "جزر",
  Tomato: "طماطم",
  Shell: "صدفة",
  Bouquet: "باقة",
  Porridge: "عصيدة",
  Pancakes: "بان كيك",
  day: "اليوم",
  place: "المكان",
  xp: "الخبرة",
  look: "المظهر",
  owned: "الملابس المملوكة",
  items: "أثاث المنزل",
  bag: "الحقيبة",
  fridge: "الثلاجة",
  plots: "الأحواض",
  business: "المشاريع",
  recipes: "الوصفات",
  unlocked: "الأماكن",
  achievements: "الإنجازات",
  done: "الأنشطة",
  energy: "الطاقة",
  hunger: "الشبع",
  floor: "الأرضية",
  wallpaper: "الجدران",
  paints: "الطلاء",
  mail: "البريد",
  plant: "زراعة",
  hair: "الشعر",
  waiting: "ينتظر",
  walking: "وصول",
  happy: "سعيد",
  leaving: "مغادرة",
  reading: "يقرأ القائمة",
  before: "قبل",
  after: "بعد",
  note: "السبب",
  amount: "الكمية",
  detail: "التفاصيل",
  id: "المعرّف",
};
const gifts = [
  "Strawberry",
  "Rose",
  "Tulip",
  "Honey",
  "Berry seed",
  "Flour",
  "Milk",
  "Cupcake",
  "Cocoa",
];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
Object.assign(words, {
  water: "ريّ",
  harvest: "حصاد",
  cooked: "طبق جاهز",
  style: "الطراز",
  lamp: "الإضاءة",
  outfit: "الزيّ",
  wallTone: "لون الجدران",
  time: "دقائق اليوم",
  mailDay: "آخر يوم للبريد",
  sleeping: "نائمة",
  meal: "وجبة",
  snack: "عصيدة",
  auto: "تلقائي",
  bed: "سرير",
  table: "الطاولة",
  closet: "خزانة",
  sofa: "أريكة",
  shelf: "رفّ",
  fern: "نبتة",
  rug: "سجادة",
  clock: "ساعة",
  night: "مصباح",
  seat1: "كرسي 1",
  seat2: "كرسي 2",
  seat3: "كرسي 3",
  glasses: "نظارة",
  top: "بلوزة",
  dye: "صبغة",
  shoe: "حذاء",
  hat: "قبعة",
  dress: "فستان",
  fabric: "قماش",
  pattern: "تطريز",
  take: "أخذ",
  add: "إضافة",
  mix: "خلط",
  recipe: "وصفة",
  work: "صناعة",
  upgrade: "ترقية",
  Sunflower: "دوّار الشمس",
  Pastry: "فطيرة",
  Donut: "دونات",
  Cookies: "كوكيز",
  "Honey cake": "كيكة العسل",
  "Chocolate cake": "كيكة الشوكولاتة",
  "Strawberry cake": "كيكة الفراولة",
  "Carrot cake": "كيكة الجزر",
  "Tomato seed": "بذور الطماطم",
  "Tulip bulb": "بصلة توليب",
  "Sunflower seed": "بذور دوار الشمس",
  "Rose cutting": "عقلة ورد",
  "Carrot seed": "بذور الجزر",
});
const label = (v) => esc(Object.hasOwn(words, v) ? words[v] : v);
const date = (v) =>
  v
    ? new Date(v).toLocaleString("ar-EG-u-nu-latn", {
        dateStyle: "short",
        timeStyle: "medium",
      })
    : "—";
const fmt = (t) => {
  let s = Math.max(0, Math.floor(t));
  return (
    '<bdi dir="ltr">' +
    [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":") +
    "</bdi>"
  );
};
const empty = '<p class="empty">لا توجد بيانات مسجّلة هنا بعد</p>';
const card = (title, html) =>
  '<section class="panel"><h2>' +
  title +
  "</h2>" +
  (html || empty) +
  "</section>";
const metric = (title, n) =>
  '<div class="metric">' + title + "<b>" + n + "</b></div>";
const row = (a, b = "") =>
  '<div class="row"><div>' + a + '</div><div class="end">' + b + "</div></div>";
const small = (v) => "<small>" + v + "</small>";
const pairs = (arr) =>
  "<dl>" +
  arr.map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>").join("") +
  "</dl>";
const tag = (k, name = label(k)) =>
  '<span class="badge ' + esc(k) + '">' + name + "</span>";
const show = (v) =>
  v === undefined
    ? "—"
    : v === true
      ? "✓"
      : v === false
        ? "—"
        : v === null
          ? "—"
          : typeof v === "object"
            ? pairs(Object.entries(v).map(([k, x]) => [label(k), show(x)]))
            : label(v);
const details = (title, v) =>
  "<details><summary>" + title + "</summary>" + v + "</details>";
const device = (d) =>
  d
    ? [
        label(d.type),
        esc(d.model || "الطراز غير متاح"),
        esc(d.os || "نظام غير معروف"),
        esc(d.browser || "متصفّح غير معروف"),
      ].join(" · ")
    : "—";
let data,
  view = "overview",
  id = "",
  offset = 0,
  epoch = 0,
  loading = false,
  interacted = true,
  online = false,
  requestId = "";
const player = (k) => data.players.find((p) => p.id === k);
const name = (p) => esc(p.nickname || "متصفّح " + p.id.slice(0, 8));
const button = (k, text) =>
  '<button class="link" data-id="' + esc(k) + '">' + text + "</button>";
const link = (k) => button(k, name(player(k) ?? { id: k }));
const nav = document.querySelector("nav");
nav.innerHTML = Object.entries(sections)
  .map(
    ([key, [title, path]]) =>
      '<button data-view="' +
      key +
      '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      path +
      '"/></svg>' +
      title +
      "</button>",
  )
  .join("");
for (const el of document.querySelectorAll(".logo"))
  el.append($("logo").content.cloneNode(true));
for (const gift of gifts)
  $("tools").elements.gift.add(new Option(words[gift], gift));
function page(rows, mapper) {
  return (
    rows.slice(0, 50).map(mapper).join("") +
    (offset || rows.length > 50
      ? '<div class="pages"><button data-page="-50" ' +
        (!offset ? "disabled" : "") +
        ">السابق</button>" +
        (1 + offset / 50) +
        '<button data-page="50" ' +
        (rows.length <= 50 ? "disabled" : "") +
        ">التالي</button></div>"
      : "")
  );
}
function playerRow(p) {
  return row(
    link(p.id) +
      " " +
      tag(p.status) +
      (p.live > 1 ? tag("alert", "متزامنة " + p.live) : "") +
      small(device(p.device)),
    (p.trusted ? "✓ موثوق" : p.paused ? "متوقف" : "غير مصنّف") +
      small(date(p.activity)),
  );
}
function sessionRow(x) {
  const duration = (new Date(x.ended || data.now) - new Date(x.started)) / 1000;
  return row(
    link(x.installation) +
      " " +
      tag(x.status) +
      small(device(x.device)) +
      small("بدأت " + date(x.started)) +
      details(
        "تفاصيل الجلسة",
        pairs([
          ["افتتاح", date(x.started)],
          ["آخر نشاط", date(x.activity)],
          ["آخر اتصال", date(x.seen)],
          ["وقت النهاية", date(x.ended)],
          ["سبب النهاية", label(x.reason) || "—"],
          ["التبويب", esc(x.tab)],
          ["الجلسة", esc(x.id)],
        ]),
      ),
    fmt(duration) +
      small(
        x.ended
          ? label(x.reason)
          : "دون تفاعل " +
              fmt((new Date(data.now) - new Date(x.activity)) / 1000),
      ),
  );
}
function eventRow(e) {
  const changes = Object.entries(e.changes)
    .map(([key, v]) => {
      if (!Array.isArray(v) || v.length !== 2) return row(label(key), show(v));
      const [a, b] = v;
      if (a && b && typeof a === "object" && typeof b === "object") {
        return details(
          label(key),
          [...new Set([...Object.keys(a), ...Object.keys(b)])]
            .filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
            .map((k) =>
              row(label(k), show(a[k] ?? null) + " ← " + show(b[k] ?? null)),
            )
            .join(""),
        );
      }
      return row(label(key), show(a) + " ← " + show(b));
    })
    .join("");
  return row(
    "<h3>" +
      e.kind.split(":").map(label).join(" · ") +
      "</h3>" +
      small(date(e.occurred)) +
      details(
        "تفاصيل",
        small(esc(e.kind)) +
          small("استلام الخادم " + date(e.received)) +
          small("الجلسة " + esc(e.session)) +
          changes,
      ),
    link(e.installation),
  );
}
function profile(p) {
  const s = p.profile;
  const stats =
    '<div class="metrics">' +
    metric("Coins", esc(s.money)) +
    metric("البلورات", esc(s.crystals)) +
    metric("مدة النشاط", fmt(data.lifetime?.seconds || 0)) +
    metric("كل الجلسات", p.count) +
    "</div>";
  const tabs = ["sessions", "events", "tools"]
    .map(
      (k) =>
        '<button class="light" data-view="' +
        k +
        '">' +
        sections[k][0] +
        "</button>",
    )
    .join(" ");
  const fields = [
    "day",
    "xp",
    "place",
    "energy",
    "hunger",
    "floor",
    "wallpaper",
  ];
  return (
    stats +
    card(
      name(p) + " " + tag(p.status),
      small(p.id) +
        small(device(p.device)) +
        small("أول ظهور " + date(p.created)) +
        small("آخر مزامنة " + date(p.updated)) +
        "<p>" +
        tabs +
        "</p>",
    ) +
    '<div class="grid">' +
    card(
      "التقدّم",
      pairs(
        fields.map((k) => [
          label(k),
          typeof s[k] === "number" ? Math.floor(s[k]) : show(s[k]),
        ]),
      ),
    ) +
    card("الحقيبة", show(s.bag || {})) +
    "</div>" +
    card(
      "محتويات الحفظ المبلّغ عنها",
      Object.entries(s)
        .filter(
          ([k]) =>
            !fields.includes(k) && !["money", "crystals", "bag"].includes(k),
        )
        .map(([k, v]) => details(label(k), show(v)))
        .join(""),
    ) +
    card("آخر الجلسات", data.sessions.slice(0, 4).map(sessionRow).join("")) +
    card("النشاط الأخير", data.events.slice(0, 8).map(eventRow).join(""))
  );
}
function draw() {
  const p = player(id),
    list = data.players;
  $("heading").textContent =
    view === "profile" ? "ملف المتصفّح" : sections[view][0];
  $("who").textContent =
    data.actor + " · " + (data.role === "owner" ? "مسؤول" : "مشاهدة فقط");
  $("health").textContent =
    "● آخر تحديث " + new Date(data.now).toLocaleTimeString("ar-EG-u-nu-latn");
  for (const b of nav.children)
    b.setAttribute("aria-current", String(b.dataset.view === view));
  $("days").hidden = view !== "stats";
  $("clear").hidden = !id;
  $("status").hidden = $("search").hidden = view !== "players";
  $("category").hidden = $("kind").hidden = view !== "events";
  $("tools").hidden = view !== "tools" || !p || data.role !== "owner";
  $("history").innerHTML = "";
  const stat = data.stats,
    total = stat.reduce((n, x) => n + x.active, 0),
    sessions = stat.reduce((n, x) => n + x.sessions, 0);
  const top =
    '<div class="metrics">' +
    metric("متصفّحات مسجّلة", list.length) +
    metric("نشط الآن", list.filter((x) => x.status === "online").length) +
    metric(
      "جلسات مفتوحة",
      list.reduce((n, x) => n + x.live, 0),
    ) +
    metric("متصفّحات متزامنة", list.filter((x) => x.live > 1).length) +
    "</div>";
  let html =
    p && view !== "profile"
      ? card(
          name(p),
          small(device(p.device)) +
            small(p.id) +
            (p.paused ? tag("alert", "متوقف") : "") +
            (p.trusted ? tag("online", "موثوق") : ""),
        )
      : "";
  if (view === "overview")
    html +=
      top +
      card(
        "جلسات متزامنة",
        list
          .filter((x) => x.live > 1)
          .map(playerRow)
          .join(""),
      ) +
      card("آخر المتصفّحات", list.slice(0, 8).map(playerRow).join("")) +
      card("آخر الأنشطة", data.events.slice(0, 6).map(eventRow).join(""));
  if (view === "players") {
    const q = $("search").value.toLowerCase(),
      f = $("status").value;
    html += card(
      "كل متصفّح له ملف مستقل",
      list
        .filter(
          (x) =>
            (!f ||
              x.status === f ||
              (f === "multi" && x.live > 1) ||
              (f === "unknown" && !x.trusted)) &&
            [x.id, x.nickname, ...Object.values(x.device || {})]
              .join(" ")
              .toLowerCase()
              .includes(q),
        )
        .map(playerRow)
        .join(""),
    );
  }
  if (view === "profile" && p) html = profile(p);
  if (view === "events")
    html += card("النشاط المبلّغ عنه", page(data.events, eventRow));
  if (view === "sessions")
    html += card("الجلسات حسب تاريخ البدء", page(data.sessions, sessionRow));
  if (view === "stats") {
    const inactive = list.filter(
      (x) => !stat.some((t) => t.installation === x.id && t.active > 0),
    );
    html +=
      '<div class="metrics">' +
      metric("متصفّحات نشطة", list.length - inactive.length) +
      metric("عدد الجلسات", sessions) +
      metric("مدة النشاط", fmt(total)) +
      metric(
        "متوسط وقت الاتصال",
        sessions
          ? fmt(stat.reduce((n, x) => n + x.duration, 0) / sessions)
          : "—",
      ) +
      "</div>" +
      card(
        "الأكثر نشاطًا",
        stat
          .map((x) =>
            row(
              link(x.installation) +
                '<progress class="bar" max="' +
                (stat[0].active || 1) +
                '" value="' +
                x.active +
                '"></progress>',
              fmt(x.active),
            ),
          )
          .join(""),
      ) +
      card("دون نشاط مسجّل في الفترة", inactive.map(playerRow).join(""));
  }
  if (view === "audit")
    html += card(
      "سجل المسؤولين",
      page(data.audit, (x) =>
        row(
          label(x.action) +
            " · " +
            esc(x.actor) +
            small(date(x.created)) +
            details("التفاصيل", show(x.details)),
          x.target ? link(x.target) : "",
        ),
      ),
    );
  if (view === "tools") {
    if (!p) html += card("اختاري ملفًا لإدارته", list.map(playerRow).join(""));
    else
      html += card(
        "الرصيد الأخير",
        esc(p.profile.money) +
          " Coins · 💎 " +
          esc(p.profile.crystals) +
          small(
            "التنفيذ عند الاتصال بتبويب واحد. إيقاف المشاركة لا يمنع اللعب المحلي.",
          ),
      );
    $("history").innerHTML = card(
      "الطلبات الإدارية",
      page(data.commands, (x) =>
        row(
          link(x.installation) +
            " · " +
            label(x.operation) +
            " " +
            label(x.detail) +
            " " +
            (x.amount || "") +
            small(esc(x.note)) +
            small(date(x.created)) +
            (x.result ? show(x.result) : ""),
          tag(x.status),
        ),
      ),
    );
  }
  const opened = Array.from($("content").querySelectorAll("details[open]")).map(
    (e) => e.textContent,
  );
  $("content").innerHTML = html;
  for (const el of $("content").querySelectorAll("details"))
    if (opened.includes(el.textContent)) el.open = true;
}
async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-MLW-Admin": "1",
      "X-Interaction": interacted ? "1" : "0",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw res.status;
  return res.json();
}
function lock() {
  online = false;
  epoch++;
  data = null;
  id = "";
  view = "overview";
  offset = 0;
  $("console").hidden = true;
  $("gate").hidden = false;
  for (const k of ["content", "history", "warning", "who", "result"])
    $(k).replaceChildren();
  $("tools").reset();
  $("login").reset();
  $("search").value = $("kind").value = "";
}
async function refresh() {
  const current = epoch;
  try {
    const result = await api(
      "/report?" +
        new URLSearchParams({
          view,
          id,
          offset,
          days: $("days").value,
          kind: $("kind").value,
        }),
    );
    if (current !== epoch) return;
    data = result;
    interacted = false;
    online = true;
    $("gate").hidden = true;
    $("console").hidden = false;
    $("warning").textContent = "";
    draw();
  } catch (e) {
    if (current !== epoch) return;
    if (e === 401) {
      lock();
      return;
    }
    $("health").textContent = "تعذّر التحديث";
    $("warning").textContent = "البيانات غير محدّثة. تحققي من الاتصال.";
    if (!online) $("error").textContent = "تعذّر الاتصال بالخادم";
    console.error("تعذّر تحميل لوحة الإدارة", e);
  }
}
function navigate(next, target = "") {
  view = next;
  id = target;
  offset = 0;
  epoch++;
  requestId = "";
  $("content").innerHTML = "";
  $("history").innerHTML = "";
  $("result").textContent = "";
  $("tools").hidden = true;
  $("tools").reset();
  formMode();
  $("category").value = $("kind").value = "";
  $("search").value = "";
  $("status").value = "";
  window.scrollTo(0, 0);
  void refresh();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.view)
    navigate(
      b.dataset.view,
      ["sessions", "events", "tools"].includes(b.dataset.view) ? id : "",
    );
  if (b.dataset.id)
    navigate(view === "tools" && !id ? "tools" : "profile", b.dataset.id);
  if (b.dataset.page) {
    offset = Math.max(0, offset + Number(b.dataset.page));
    epoch++;
    void refresh();
  }
});
for (const k of ["pointerdown", "keydown"])
  document.addEventListener(k, () => (interacted = true));
$("clear").onclick = () => navigate(view === "profile" ? "players" : view);
$("days").onchange = () => {
  epoch++;
  void refresh();
};
$("search").oninput = $("status").onchange = () => data && draw();
$("category").onchange = () => {
  $("kind").value = $("category").value;
  offset = 0;
  epoch++;
  void refresh();
};
$("kind").oninput = () => {
  $("category").value = "";
  offset = 0;
  epoch++;
  void refresh();
};
$("login").onsubmit = async (e) => {
  e.preventDefault();
  const b = e.target.querySelector("button");
  b.disabled = true;
  try {
    await api("/login", Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    $("error").textContent = "";
    await refresh();
  } catch (err) {
    $("error").textContent =
      err === 429
        ? "محاولات كثيرة. انتظري دقيقة."
        : "تحققي من بيانات الدخول واستخدمي رمزًا جديدًا.";
  } finally {
    b.disabled = false;
  }
};
$("logout").onclick = async () => {
  try {
    await api("/logout", {});
    lock();
  } catch {
    $("warning").textContent = "تعذّر تسجيل الخروج. حاولي مجددًا.";
  }
};
function formMode() {
  const op = $("tools").elements.operation.value;
  for (const [key, active] of Object.entries({
    qty: ["gift", "money", "crystals"].includes(op),
    gift: op === "gift",
    rename: op === "rename",
    switch: ["trust", "pause"].includes(op),
  })) {
    $(key).hidden = !active;
    $(key).querySelector("input,select").disabled = !active;
  }
  $("switch").querySelector("select").innerHTML =
    op === "trust"
      ? '<option value="1">جهاز موثوق</option><option value="0">إزالة الثقة</option>'
      : '<option value="1">إيقاف المشاركة</option><option value="0">استئناف بعد إعادة فتح اللعبة</option>';
}
$("tools").elements.operation.onchange = formMode;
$("tools").oninput = () => {
  requestId = "";
};
$("tools").onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    b = form.querySelector("button"),
    v = Object.fromEntries(new FormData(form));
  const detail = v.gift || v.nickname || "",
    amount = Number(v.amount || v.flag || 0);
  if (
    !confirm(
      [
        player(id).nickname || id,
        form.elements.operation.selectedOptions[0].textContent,
        v.flag ? form.elements.flag.selectedOptions[0].textContent : amount,
        words[detail] || detail,
        v.note,
      ].join("\n"),
    )
  )
    return;
  b.disabled = true;
  try {
    requestId ||= crypto.randomUUID();
    const r = await api("/command", {
      id: requestId,
      target: id,
      operation: v.operation,
      detail,
      amount,
      note: v.note,
    });
    $("result").textContent = r.duplicate
      ? "سُجّل هذا الطلب سابقًا"
      : r.queued
        ? "بانتظار تأكيد اللعبة"
        : "تمّ الحفظ";
    requestId = "";
    form.reset();
    formMode();
    await refresh();
  } catch {
    $("result").textContent =
      "تعذّر تأكيد الطلب. راجعي السجل قبل تعديل البيانات.";
  } finally {
    b.disabled = false;
  }
};
await refresh();
setInterval(async () => {
  if (online && !document.hidden && !loading) {
    loading = true;
    await refresh();
    loading = false;
  }
}, 5000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && online) void refresh();
});
