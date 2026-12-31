import { s, earn, give, prices } from "./state";
import { item, coins, type Place } from "./arabic";
import { modal, button as btn, toast, closeMenu } from "./ui";
import { pic } from "./cards";
import { fx } from "./audio";

type Chapter = [string, string, string, number, Place, string, string];
const story: Chapter[] = [
  [
    "رسالة من جدّتي",
    "انطفأت فوانيس قرية اللوز ليلة العاصفة. في صندوق البريد بذور لأوّل فانوس.",
    "mail",
    1,
    "garden",
    "افتحي البريد",
    "mail",
  ],
  [
    "بذور الأمل",
    "نحتاج ثمرة من حديقة الدار لنجمع أهل الحي حول مائدة واحدة.",
    "harvest",
    1,
    "garden",
    "ازرعي واسقي ثم احصدي",
    "",
  ],
  [
    "فطور الجيران",
    "أطعمي الدجاج من المحصول واسقيه من النافورة، ثم اجمعي البيض. أو اعتني بقطنة واجمعي الصوف.",
    "produce",
    1,
    "garden",
    "رعاية المزرعة",
    "",
  ],
  [
    "رائحة البنّ",
    "ضوء المقهى سيعيد الزوّار. افتحيه وقدّمي فنجانين على الطاولات.",
    "drinks",
    2,
    "cafe",
    "قدّمي فنجانين",
    "",
  ],
  [
    "كعكة الافتتاح",
    "يريد الصغار حلوى من فرن سما. اخبزي طلب زبون ووصّليه إليه.",
    "desserts",
    1,
    "dessert",
    "قدّمي الحلوى",
    "",
  ],
  [
    "شريط من النور",
    "اصنعي زينة المهرجان من صوف وباقة أو زهرة. خذيها إلى شجرة الساحة.",
    "garland",
    1,
    "square",
    "نسج زينة الساحة",
    "beacon",
  ],
  [
    "دعوة إلى العيد",
    "حضّري سلّة من المزرعة وسلّميها لعربة الجيران في الساحة.",
    "parcels",
    1,
    "square",
    "عربة الجيران",
    "parcel",
  ],
  [
    "ليلة الفوانيس",
    "اجمعي نجوم الساحة قبل أن يتلاشى ضوؤها لإطلاق مهرجان القرية.",
    "festival",
    1,
    "square",
    "ابدئي الليلة",
    "beacon",
  ],
];
export const chapter = () => Math.min(story.length, s.done.lanterns || 0);
const progress = (c: Chapter) => Math.min(c[3], s.done[c[2]] || 0);
export function compass() {
  const i = chapter(),
    c = story[i];
  return c
    ? "\u2066" +
        (i + 1) +
        " / 8\u2069 · " +
        c[0] +
        (progress(c) === c[3] ? " ✨" : "")
    : "موسم النجوم · " + (s.done.festival || 1);
}
export function journal() {
  const i = chapter(),
    c = story[i];
  const steps = story
    .map(
      (_, j) =>
        '<i class="' + (j < i ? "burn" : j === i ? "next" : "") + '">🏮</i>',
    )
    .join("");
  modal(
    "حكاية قرية اللوز",
    "map",
    '<div class="saga"><div>' +
      steps +
      "</div><h2>" +
      compass() +
      "</h2><p>" +
      (c
        ? c[1]
        : "عادت الأنوار! تجدّد عربة الجيران طلباتها يوميًا. اجمعي النجوم لتحطيم رقمكِ القياسي.") +
      "</p>" +
      (c
        ? '<progress value="' +
          progress(c) +
          '" max="' +
          c[3] +
          '"></progress><b>' +
          progress(c) +
          " / " +
          c[3] +
          "</b>" +
          (progress(c) === c[3]
            ? btn(
                "tale:claim:" + i,
                "أضيئي الفانوس · " + coins(10 + i * 3) + (i % 2 ? " + 💎" : ""),
              )
            : btn("tale:next", c[5]))
        : btn("tale:next", "إلى المهرجان")) +
      btn("travel:square", "🏮 ساحة الفوانيس") +
      btn("build", "🏗️ عمارة القرية") +
      btn("map", "خريطة القرية") +
      "</div>",
  );
}
const orders = [
  ["Strawberry", "Egg"],
  ["Tomato", "Carrot"],
  ["Wool", "Tulip"],
  ["Honey cake", "Strawberry"],
  ["Cookies", "Rose"],
  ["Chocolate cake", "Milk"],
];
const order = (i: number) =>
  orders[i === 0 ? 0 : i === 1 ? 1 + (s.day % 2) : 3 + (s.day % 3)];
const payment = (i: number) =>
  order(i).reduce((n, k) => n + (prices[k] || 3), 12 + 6 * i);
export function parcels() {
  modal(
    "عربة الجيران",
    "bag",
    '<p class="bagHelp">اختاري سلّة لتسليم محتوياتها. تتغيّر الطلبات صباحًا.</p>' +
      ["فطور ليان", "مؤونة الجيران", "ضيافة المهرجان"]
        .map((title, i) => {
          const items = order(i),
            paid = s.daily["parcel" + i];
          return (
            '<section class="hamper"><strong>' +
            title +
            "</strong><div>" +
            items
              .map(
                (k) =>
                  '<span class="' +
                  (s.bag[k] ? "have" : "") +
                  '">' +
                  pic(k) +
                  " " +
                  item(k) +
                  " × 1 " +
                  (s.bag[k] ? "✓" : "") +
                  "</span>",
              )
              .join("") +
            "</div>" +
            btn(
              "tale:send:" + i,
              paid ? "وصلت ✓" : "سلّمي · " + coins(payment(i)),
              !!paid || !items.every((k) => s.bag[k] > 0),
            ) +
            "</section>"
          );
        })
        .join("") +
      btn("travel:garden", "إلى المزرعة") +
      btn("map", "الخريطة"),
  );
}
const flower = () =>
  ["Bouquet", "Tulip", "Sunflower", "Rose"].find((k) => s.bag[k] > 0);
export function beacon() {
  modal(
    "شجرة الأمنيات",
    "map",
    "<p>🏮 " +
      chapter() +
      " / 8 · " +
      compass() +
      "</p>" +
      btn("tale:book", "افتحي الحكاية") +
      (!s.done.garland
        ? btn(
            "tale:weave",
            "🧶 صوف + 💐 زهرة أو باقة · اصنعي الزينة",
            !s.bag.Wool || !flower(),
          )
        : "<p>🎀 صنعتِ زينة المهرجان</p>") +
      "<p>المسي النجوم المضيئة بالترتيب قبل نفاد الوقت. أول فوز كل يوم يمنحكِ جوهرة.</p>" +
      btn(
        "tale:race",
        chapter() < 7 ? "🔒 أضيئي 7 فوانيس" : "ابدئي سباق النجوم",
        chapter() < 7,
      ) +
      (s.done.bestRace
        ? "أفضل وقت " + (s.done.bestRace / 10).toFixed(1) + " ث"
        : ""),
  );
}
export function tale(
  key: string,
  travel: (k: Place) => void,
  go: (k: string) => void,
  celebrate: () => void,
  begin: () => void,
) {
  const [, a, n] = key.split(":"),
    i = chapter(),
    c = story[i];
  if (a === "book") return journal();
  if (a === "next") {
    const k = c?.[4] ?? "square";
    if (!s.unlocked[k]) return travel(k);
    if (s.place !== k) travel(k);
    else closeMenu();
    if (c?.[6]) go(c[6]);
    else if (k === "garden") go("local");
    else if (!c) go("beacon");
    return;
  }
  if (s.place === "square" && a === "race" && i >= 7) {
    closeMenu();
    begin();
    return;
  }
  if (a === "claim" && c && Number(n) === i && progress(c) === c[3]) {
    s.done.lanterns = i + 1;
    earn(10 + i * 3);
    if (i % 2) s.crystals++;
    if (i === 1) give("Tomato seed", 2);
    closeMenu();
    celebrate();
    fx("unlock");
    toast("🏮 أضأتِ فانوس " + c[0] + (i === 1 ? " · بذرتا طماطم" : ""));
    return;
  }
  if (s.place !== "square") return;
  if (a === "weave" && !s.done.garland && s.bag.Wool && flower()) {
    give("Wool", -1);
    give(flower()!, -1);
    s.done.garland = 1;
    celebrate();
    fx("place");
    beacon();
  }
  if (
    a === "send" &&
    /^[012]$/.test(n) &&
    !s.daily["parcel" + n] &&
    order(+n).every((k) => s.bag[k] > 0)
  ) {
    order(+n).forEach((k) => give(k, -1));
    s.daily["parcel" + n] = 1;
    s.done.parcels = (s.done.parcels || 0) + 1;
    s.done.basketSales = (s.done.basketSales || 0) + payment(+n);
    earn(payment(+n));
    fx("reward");
    celebrate();
    parcels();
  }
}
