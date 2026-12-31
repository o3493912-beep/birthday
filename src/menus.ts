import {compass,chapter} from "./lanterns";
import { s, prices, stock, level, milestones, problem } from "./state";
import { modal, button as btn, row } from "./ui";
import { num, coins, item, places, type Place } from "./arabic";
import { movable } from "./home";
import type { Area } from "./world";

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
  square:0,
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
  foodPanel();
}
import { foodPanel } from "./meals";
const category = (k: string) =>
  stock[k] && k.includes(" ")
    ? 1
    : [
          "Carrot",
          "Tomato",
          "Strawberry",
          "Tulip",
          "Rose",
          "Sunflower",
          "Bouquet",
        ].includes(k)
      ? 0
      : 2;
function grid(tabs: string[], tab: number, key: string, html: string) {
  return (
    '<div class="catalogue"><aside>' +
    tabs
      .map((name, i) =>
        btn(key + ":" + i, name, i === tab).replace(
          'class="action"',
          'class="action ' + (i === tab ? "chosen" : "") + '"',
        ),
      )
      .join("") +
    '</aside><section class="tiles">' +
    (html || "<p>لا توجد أغراض هنا بعد.</p>") +
    "</section></div>"
  );
}
function tile(img: string, name: string, action: string) {
  return (
    '<section class="tile"><i>' +
    img +
    "</i><b>" +
    name +
    "</b>" +
    action +
    "</section>"
  );
}
export function bag(tab = 0) {
  const goods = Object.keys(s.bag)
    .filter((k) => s.bag[k] && category(k) === tab)
    .map((k) =>
      tile(
        dishArt(k) || pic(k),
        item(k) + " × " + s.bag[k],
        "<small>"+(tab===1?"🌱 ازرعيها في حوض فارغ":({Tomato:"🐔 أطعمي الدجاج",Strawberry:"🐔 للدجاج أو الخروف 🐑",Carrot:"🐑 أطعمي الخروف",Wool:"🧶 للقماش في المرسم",Egg:"🍳 للطبخ والخبز"} as Record<string,string>)[k] || (prices[k]?"لبيعها وربح النقود":tab===0?"💐 اصنعي هدية":"🥣 لتحضير الوصفات"))+"</small>"+ (prices[k] ? btn("sellFood:" + k, "بيع · " + coins(prices[k])) : ""),
      ),
    )
    .join("");
  modal(
    "حقيبتي",
    "bag",
    available() +
      " 💎 " +
      s.crystals +
      " · 💧 ماء الحيوانات " +
      (s.garden.water || 0) +
      "/" +
      (s.garden.bucket ? 4 : 2) +
      "<p class='bagHelp'>"+["🌱 ازرعي بذرة واسقيها، ثم اجمعي المحصول هنا.","اختاري حوضًا فارغًا في الحديقة لزرع بذوركِ.","هذه أغراض للطبخ والصنع. وجبات سما في الثلاجة."][tab]+"</p>"+
      grid(["🍓 المحصول", "🌱 البذور", "🧺 المؤونة"], tab, "bag", goods || [
        "🧺 لا يوجد محصول بعد. ابدئي بزرع بذرة في الحديقة.",
        "🌱 لا توجد بذور. اشتري بذورًا أو افتحي بريد سما.",
        "🥚 لا توجد مكوّنات. اعتني بالدجاج لتحصلي على البيض.",
      ][tab]) +
      (tab===1 ? btn("travel:garden","🌱 إلى الحديقة") : "") +
      btn(
        tab === 2 ? "ingredients" : "shop",
        tab === 2 ? "🧺 المكوّنات" : "🌱 شراء بذور",
      ) +
      btn("farmTrip", "🐑 رعاية الحيوانات"),
  );
}
export function shop(tab = 0) {
  const list = Object.entries(stock)
    .filter(([k]) => Number(!k.includes(" ")) === tab)
    .map(([k, n]) =>
      tile(
        pic(k),
        item(k) + " × " + (s.bag[k] || 0),
        btn("buy:" + k, coins(n), s.money < n) +
          (s.fridge[k] ? btn("take:" + k, "من البيت × " + s.fridge[k]) : ""),
      ),
    )
    .join("");
  modal(
    "المؤونة",
    "shop",
    available() +
      grid(["🌱 بذور", "🥚 مكوّنات"], tab, "shop", list) +
      (tab ? btn("bag:2", "حقيبتي") : ""),
  );
}
export function furniture(tab = 0) {
  const room = s.place === "annex" ? s.annex : s.items;
  const html = Object.entries(furnishings)
    .map(([id, cost]) => {
      const stored = s.storage[s.place + id];
      if (
        (tab === 0 && (room[id] || stored)) ||
        (tab === 1 && !room[id] && !stored)
      )
        return "";
      return tile(
        pic(id),
        movable[id][0],
        room[id]
          ? btn("select:" + id, "📍 في الغرفة")
          : btn(
              "furn:" + id,
              stored ? "إعادة وضع" : coins(cost),
              !stored && s.money < cost,
            ),
      );
    })
    .join("");
  modal(
    "أثاث البيت",
    "home",
    available() +
      grid(["🛒 الأثاث", "📦 ممتلكاتي"], tab, "furniture", html) +
      btn("edit", "🎨 ترتيب الغرفة"),
  );
}
export const needs: Partial<Record<Place, [string, number, string]>> = {
  cafe: ["produce", 1, "اجمعي منتجاً من المزرعة"],
  dessert: ["drinks", 2, "قدّمي طلبين بالمقهى"],
  studio: ["care", 2, "اعتني بالحيوانين يومين"],
  craft: ["harvest", 2, "احصدي حوضين"],
  annex: ["care", 1, "اعتني بالحيوانين ليوم"],
  orchard: ["harvest", 1, "احصدي حوضاً"],
};
export function requirement(k: Place) {
  const gate = needs[k];
  return gate && (s.done[gate[0]] || 0) < gate[1]
    ? gate[2] + " (" + (s.done[gate[0]] || 0) + "/" + gate[1] + ")"
    : "";
}
export function profile() {
  modal(
    "سما",
    "face",
    '<div class="tiles">' +
      btn("styleShop", "<i>👗</i>خزانة سما") +
      btn("rewards", "<i>💎</i>متجر الجواهر · " + s.crystals) +
      "</div>" +
      row("المستوى " + num(level()), num(s.xp % 25) + " من 25 نقطة خبرة") +
      row("الأيام في القرية", num(s.day)) +
      row("⚡ الطاقة", Math.ceil(s.energy) + " / 100") +
      row(
        "🍴 الشبع",
        Math.ceil(s.hunger) +
          " / 100 · " +
          (s.hunger < 10 ? "جائعة جدًا" : s.hunger < 25 ? "وقت وجبة" : "شبعانة"),
      ) +
      "<p>🏆 إنجازاتي</p><div class=tiles>" +
      milestones
        .map(([k, title, pay, ready]) =>
          tile(
            ["🌱", "🍲", "☕", "🍩", "🏘️", "🛋️", "🐑"][
              milestones.findIndex((m) => m[0] === k)
            ],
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
                    goals: "اعتني بالحيوانين ثلاثة أيام",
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
      "</div>" +
      btn("map", "🗺️ الخريطة"),
  );
}
export function rewards() {
  modal(
    "محفظة سما",
    "face",
    '<div class="vault"><span>رصيدكِ<br><b>'+coins(s.money)+'</b></span><span>الجواهر<br><b>💎 '+s.crystals+'</b></span></div><div class="takings"><small>إجمالي المبيعات منذ الافتتاح</small>'+row("☕ المقهى",coins(s.business.sales||0))+row("🍰 الحلويات",coins(s.business.sweetSales||0))+row("🧺 السلال",coins(s.done.basketSales||0))+'</div>'+
    "<p>💎 " +
      s.crystals +
      ' · جوهرة لكل يومين من رعاية الحيوانين، وأخرى لكل 5 طلبات ناجحة.</p><div class="tiles">' +
      tile(
        "🌱",
        "تربة خصبة · حصاد إضافي",
        btn(
          "rare:soil",
          s.garden.soil ? "✓ ملككِ" : "💎 2",
          !!s.garden.soil || s.crystals < 2,
        ),
      ) +
      tile(
        "💧",
        "دلو كبير · 4 حصص",
        btn(
          "rare:bucket",
          s.garden.bucket ? "✓ ملككِ" : "💎 3",
          !!s.garden.bucket || s.crystals < 3,
        ),
      ) +
      tile(
        "✨",
        "إكرامية +5 لكل طلب",
        btn(
          "rare:tips",
          s.garden.tips ? "✓ ملككِ" : "💎 5",
          !!s.garden.tips || s.crystals < 5,
        ),
      ) +
      "</div>"+btn("build","🏗️ مشاريع القرية"),
  );
}
export function map(area: Area) {
  const list = (
    [
      "home",
      "garden",
      "square",
      "cafe",
      "dessert",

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
        '<span class="villa">'+art + "</span>"+
          "<strong>" +
          (k === "cafe" ? s.cafeName.replace(/[^؀-ۿ 0-9]/g, "") : places[k]) +
          "</strong><small>" +
          detail +
          "</small><b>" +
          (here
            ? "📍 هنا"
            : owned
              ? "زيارة ←"
              : "🔒 " +
                (requirement(k) || coins(costs[k]))) +
          "</b>",
        here,
      );
    })
    .join("");
  modal(
    "قرية اللوز",
    "map",
    '<div class="atlas">'+btn("tale:book","🏮 "+compass()+" ←")+'<section class="island"><svg class="paths" viewBox="0 0 300 540" preserveAspectRatio="none"><path stroke="#76c5d6" stroke-width="32" d="M-30 70Q200 100 90 280T330 450"/><path fill="none" stroke="#ffe2aa" stroke-linecap="round" stroke-width="16" d="M55 58Q150 122 247 53M150 90V440M45 247Q150 120 255 247M45 247V383L150 440L250 380V250"/></svg>'+list+'</section><small>🏮 '+chapter()+' / 8 · اختاري مبنى للسفر أو لمعرفة شروط افتتاحه</small></div>',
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
    "<p>اسحبي عصا التحكّم للمشي ومدّيها للحافة للركض. المسِي الأرض أو أيّ غرض لتتوجّه سما إليه.</p><p>اسحبي المشهد لتدوير الكاميرا. باعدي بين إصبعين للتقريب، وقرّبيهما للتبعيد.</p><p>ابدئي بصندوق البريد الأحمر. نظّفي حوضًا ثم ازرعي البذور واسقيها. بيعي المحصول من الحقيبة.</p><p>أطعمي الحيوانات من المحصول واسقيها من النافورة. اختاري التزيين داخل البيت لشراء الأثاث، وافتحي الخريطة لزيارة الأماكن أو افتتاح مشروعك. المسِي صورة سما لاستلام مكافآت الإنجازات.</p><p>على الحاسوب استخدمي الأسهم للمشي، ومفتاح التبديل للركض، وعجلة الفأرة للتقريب.</p>" +
      btn("close", "هيا نلعب"),
  );
}
