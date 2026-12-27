import { s, prices, stock, jobs, level, milestones, problem } from "./state";
import { modal, button as btn, row } from "./ui";
import { num, coins, item, places, type Place } from "./arabic";
import { movable } from "./home";
import type { Area } from "./world";
import { tasks, meals, nutrition } from "./daily";
import { pic, destination } from "./cards";
import { dishArt } from "./kitchen";
import { audioError } from "./audio";
export const furnishings: Record<string, number> = {
  bed: 50,
  sofa: 58,
  table: 36,
  night: 21,
  closet: 48,
  seat1: 18,
  seat2: 18,
  rug: 20,
  fern: 27,
  seat3: 22,
  shelf: 55,
  clock: 46,
};
export const costs: Record<Place, number> = {
  boutique: 0,
  decor: 0,
  annex: 90,
  craft: 28,
  studio: 68,
  orchard: 35,
  home: 0,
  garden: 0,
  cafe: 45,
  dessert: 65,
};
const available = () => "<em>رصيدكِ الآن " + coins(s.money) + "</em>";
export function fridge() {
  modal(
    "الثلاجة",
    "bag",
    Object.entries(s.fridge)
      .map(([k, n]) =>
        row(item(k) + " × " + num(n), btn("take:" + k, "خذي واحدة", n < 1)),
      )
      .join("") +
      btn("shop", "شراء مكوّنات") +
      btn("snack", "🥣 حضّري عصيدة الشوفان"),
  );
}
export function bag() {
  modal(
    "حقيبتي",
    "bag",
    available() +
      " · 💎 " +
      s.crystals +
      btn("snack", "🥣 حضّري عصيدة الشوفان") +
      btn("recipes", "📖 دفتر الوصفات") +
      '<section class="goods">' +
      Object.keys(s.bag)
        .filter((k) => s.bag[k])
        .map((k) => {
          const food = meals(k);
          return (
            '<section class="good"><i>' +
            (dishArt(k) || pic(k)) +
            "</i><strong>" +
            item(k) +
            " × " +
            s.bag[k] +
            "</strong>" +
            (food ? btn("meal:" + k, "تناول · +" + nutrition(k)) : "") +
            (prices[k]
              ? btn(
                  (food ? "sellFood:" : "sell:") + k,
                  "بيع · " + coins(prices[k]),
                )
              : food
                ? ""
                : btn("shop", "المزيد")) +
            "</section>"
          );
        })
        .join("") +
      "</section>" +
      (!Object.values(s.bag).some(Boolean)
        ? "<p>افتحي البريد للحصول على هدية البداية.</p>"
        : ""),
  );
}
export function shop() {
  modal(
    "سوق القرية",
    "shop",
    available() +
      btn("travel:boutique", "دار الأزياء") +
      btn("travel:decor", "معرض الأثاث") +
      btn("furniture", "الأثاث والزينة") +
      "<p>البذور والأزهار</p>" +
      listing(true) +
      "<p>مكوّنات المطبخ</p>" +
      listing(false),
  );
}
function listing(seeds: boolean) {
  return Object.entries(stock)
    .filter(([k]) => k.includes(" ") === seeds)
    .map(([k, n]) =>
      row(
        pic(k) +
          " " +
          item(k) +
          "<br><small>معكِ " +
          num(s.bag[k] || 0) +
          "</small>",
        btn("buy:" + k, "شراء · " + coins(n), s.money < n),
      ),
    )
    .join("");
}
export function furniture() {
  const owned = s.place === "annex" ? s.annex : s.items;
  modal(
    "الأثاث والزينة",
    "home",
    available() +
      '<section class="goods">' +
      Object.entries(furnishings)
        .sort(([a], [b]) => Number(!!owned[a]) - Number(!!owned[b]))
        .map(([id, cost]) => {
          const have = !!owned[id];
          return (
            '<section class="good"><i>' +
            pic(id) +
            "</i><strong>" +
            movable[id][0] +
            "</strong>" +
            btn(
              "furn:" + id,
              have ? "✓ في الغرفة" : "معاينة · " + coins(cost),
              have || s.money < cost,
            ) +
            "</section>"
          );
        })
        .join("") +
      "</section>" +
      btn("edit", "ترتيب البيت") +
      btn("garden:menu", "زينة الحديقة"),
  );
}
export function profile() {
  modal(
    "سما",
    "face",
    btn("styleShop", "خزانة سما") +
      row("المستوى " + num(level()), num(s.xp % 25) + " من 25 نقطة خبرة") +
      row("الأيام في القرية", num(s.day)) +
      row("⚡ الطاقة", Math.ceil(s.energy) + " / 100") +
      row(
        "🍴 الشبع",
        Math.ceil(s.hunger) +
          " / 100 · " +
          (s.hunger <= 15 ? "جائعة جدًا" : s.hunger < 45 ? "جائعة" : "شبعانة"),
      ) +
      btn("rewards", "💎 المكافآت · " + s.crystals) +
      "<p>🏆 إنجازاتي</p>" +
      milestones
        .map(([k, title, pay, ready]) =>
          row(
            title +
              ("<br><small>" +
                (
                  {
                    grow: "اجمعي محصولين",
                    cook: "حضّري ثلاثة أطباق",
                    cafe: "قدّمي مشروبًا",
                    dessert: "بيعي حلوى في المحلّ",
                    village: "افتتحي المقهى ومحلّ الحلويات",
                    house: "اشتري قطعتين من الأثاث",
                    goals: "أنهي مهام البداية",
                  } as Record<string, string>
                )[k] +
                "</small>"),
            s.achievements[k]
              ? "<em>✓ استلمتِها</em>"
              : btn(
                  "claim:" + k,
                  ready() ? "استلام · " + coins(pay) : coins(pay),
                  !ready(),
                ),
          ),
        )
        .join("") +
      btn("journal", "مهامي"),
  );
}
export function rewards() {
  modal(
    "مكافآت اليوم",
    "journal",
    available() +
      " · 💎 " +
      s.crystals +
      tasks()
        .map((g) =>
          row(
            g.icon + " " + g.title,
            btn(
              "daily:" + g.id,
              g.claimed ? "✓ استلمتِها" : "💎 1 · " + coins(6),
              !g.complete || g.claimed,
            ),
          ),
        )
        .join("") +
      btn("exchange", "استبدال 3 💎 مقابل " + coins(24), s.crystals < 3) +
      "<p>تُضاف المكافآت المكتسبة تلقائيًا عند النوم.</p>",
  );
}
export function journal() {
  modal(
    "مهام سما",
    "journal",
    '<section class="dailyGrid">' +
      tasks()
        .map((g) =>
          row(
            g.icon +
              " " +
              g.title +
              '<progress max="' +
              g.total +
              '" value="' +
              g.count +
              '"></progress>',
            g.complete ? "✓" : g.count + "/" + g.total,
          ),
        )
        .join("") +
      "</section>" +
      btn("rewards", "🎁 المكافآت") +
      btn("profile", "🏆 الإنجازات") +
      "<p>بداية جديدة</p>" +
      jobs
        .map(([key, name, n, pay]) =>
          row(
            name,
            (s.done[key] || 0) >= n
              ? "<em>✓ تمّت</em>"
              : num(s.done[key] || 0) + " من " + num(n) + " · " + coins(pay),
          ),
        )
        .join("") +
      btn("recipes", "دفتر الوصفات"),
  );
}
export function map(area: Area) {
  const list = (
    [
      "home",
      "garden",
      "cafe",
      "dessert",
      "boutique",
      "decor",
      "annex",
      "orchard",
      "studio",
      "craft",
    ] as Place[]
  )
    .map((k) => {
      const here = s.place === k,
        owned = s.unlocked[k];
      const { art, detail } = destination(k);
      return btn(
        "travel:" + k,
        art +
          "<strong>" +
          (k === "cafe" ? s.cafeName.replace(/[^؀-ۿ 0-9]/g, "") : places[k]) +
          "</strong><small>" +
          detail +
          "</small><b>" +
          (here ? "📍 هنا" : owned ? "زيارة ←" : "🔒 " + coins(costs[k])) +
          "</b>",
        here || (!owned && s.money < costs[k]),
      );
    })
    .join("");
  modal(
    "خريطة القرية",
    "map",
    available() +
      '<section class="town">' +
      list +
      "</section>" +
      "<p>وجهات قريبة</p>" +
      area.things
        .filter((o) => !/^table\d/.test(o.id) && o.id !== "barista")
        .map((o) =>
          row(
            o.id.startsWith("plot")
              ? "حوض " + num(1 + Number(o.id.slice(4))) + " · " + o.name
              : o.name,
            btn("go:" + o.id, "اذهبي"),
          ),
        )
        .join(""),
  );
}
function slider(id: "music" | "effects", title: string) {
  return (
    '<label class="volume">' +
    title +
    ' <output id="' +
    id +
    '-value">' +
    num(Math.round(s[id] * 100)) +
    '٪</output><input aria-label="' +
    title +
    '" type="range" min="0" max="100" id="' +
    id +
    '" value="' +
    Math.round(s[id] * 100) +
    '"></label>'
  );
}
export function settings() {
  modal(
    "الإعدادات",
    "gear",
    slider("music", "الموسيقى") +
      slider("effects", "المؤثرات") +
      (audioError ? "<p>تعذّر تشغيل الصوت</p>" : "") +
      row("دليل الحركة واللعب", btn("help", "عرض")) +
      row("تلميحات الحركة", btn("hints", s.hints ? "إخفاء" : "إظهار")) +
      "<p>☁ يُحفظ تقدّمكِ تلقائيًا على هذا الجهاز.</p>" +
      btn("lock", "قفل اللعبة ونسيان كلمة السر") +
      (problem ? "<p>" + problem + "</p>" : ""),
  );
}
export function help() {
  modal(
    "كيف ألعب؟",
    "journal",
    "<p>اسحبي عصا التحكّم للمشي ومدّيها للحافة للركض. المسِي الأرض أو أيّ غرض لتتوجّه سما إليه.</p><p>اسحبي المشهد لتدوير الكاميرا. باعدي بين إصبعين للتقريب، وقرّبيهما للتبعيد.</p><p>ابدئي بصندوق البريد الأحمر. نظّفي حوضًا ثم ازرعي البذور واسقيها. بيعي المحصول من الحقيبة.</p><p>زوري السوق لجلب المكوّنات والأثاث، وافتحي الخريطة لزيارة الأماكن أو افتتاح مشروعك. المسِي صورة سما لاستلام مكافآت الإنجازات.</p><p>على الحاسوب استخدمي الأسهم للمشي، ومفتاح التبديل للركض، وعجلة الفأرة للتقريب.</p>" +
      btn("close", "هيا نلعب"),
  );
}
