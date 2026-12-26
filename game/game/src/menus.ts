import { s, prices, stock, jobs, level, milestones, problem } from "./state";
import { modal, button as btn, row } from "./ui";
import { num, coins, item, places, type Place } from "./arabic";
import { movable } from "./home";
import type { Area } from "./world";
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
      .join("") + btn("shop", "شراء مكوّنات"),
  );
}
export function bag() {
  modal(
    "حقيبتي",
    "bag",
    Object.keys(s.bag)
      .filter((k) => s.bag[k])
      .map((k) =>
        row(
          item(k) + " × " + num(s.bag[k]),
          prices[k]
            ? btn("sell:" + k, "بيع · " + coins(prices[k]))
            : btn("shop", "شراء المزيد"),
        ),
      )
      .join("") ||
      "<p>حقيبتك فارغة. افتحي صندوق البريد الأحمر لتجدي هديّة من جدّتك.</p>",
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
        item(k) + "<br><small>معكِ " + num(s.bag[k] || 0) + "</small>",
        btn("buy:" + k, "شراء · " + coins(n), s.money < n),
      ),
    )
    .join("");
}
export function furniture() {
  modal(
    "الأثاث والزينة",
    "home",
    available() +
      Object.entries(furnishings)
        .map(([id, cost]) =>
          row(
            movable[id][0],
            btn(
              "furn:" + id,
              (s.place === "annex" ? s.annex : s.items)[id]
                ? "في البيت"
                : coins(cost),
              !!(s.place === "annex" ? s.annex : s.items)[id] || s.money < cost,
            ),
          ),
        )
        .join("") +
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
      "<p>إنجازاتي</p>" +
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
export function journal() {
  modal(
    "مهام سما",
    "journal",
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
      "<p>مهام اليوم</p>" +
      row("اجمعي صدفة عند البركة", s.daily.shell ? "✓" : "صدفة للبيع") +
      row("اغسلي الصحون في المطبخ", s.daily.wash ? "✓" : "4 Coins") +
      btn("recipes", "دفتر الوصفات") +
      btn("profile", "الإنجازات والمكافآت"),
  );
}
export function map(area: Area) {
  const list = (Object.keys(places) as Place[])
    .map((k) => {
      const here = s.place === k,
        owned = s.unlocked[k];
      return row(
        k === "cafe" ? s.cafeName.replace(/[^؀-ۿ 0-9]/g, "") : places[k],
        btn(
          "travel:" + k,
          here ? "أنتِ هنا" : owned ? "زيارة" : "افتتاح · " + coins(costs[k]),
          here || (!owned && s.money < costs[k]),
        ),
      );
    })
    .join("");
  modal(
    "خريطة القرية",
    "map",
    available() +
      list +
      "<p>وجهات قريبة</p>" +
      area.things
        .filter((o) => !/^table\d/.test(o.id))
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
      row(
        "جودة الرسوم",
        btn("quality", ["اقتصادية", "تلقائية", "عالية"][s.quality]),
      ) +
      row("إرشادات اللعب", btn("help", "عرض")) +
      row("تلميحات الشاشة", btn("hints", s.hints ? "مفعّلة" : "متوقّفة")) +
      row("مرور الوقت", btn("speed", s.speed ? "مستمرّ" : "متوقّف")) +
      btn("reset", "إعادة ضبط الكاميرا") +
      btn("save", "حفظ التقدّم") +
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
