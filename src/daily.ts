import { s, earn, give, prices } from "./state";
import { item, coins } from "./arabic";
export const meals = (id: string) =>
  id === "Porridge" ||
  ["Strawberry", "Tomato", "Carrot", "Milk"].includes(id) ||
  (!!prices[id] && /cake|Pancakes|pancakes|Cookies|Pastry|Donut/.test(id));
export const nutrition = (id: string) =>
  id === "Milk"
    ? 18
    : ["Strawberry", "Tomato", "Carrot"].includes(id)
      ? 24
      : 55;
const duties: Record<string, [string, string, number]> = {
  mail: ["💌", "اقرئي بريد اليوم", 1],
  eat: ["🍽️", "تناولي وجبة", 1],
  wash: ["🫧", "اغسلي الصحون", 1],
  shell: ["🐚", "ابحثي عن صدفة", 1],
  cook: ["🥞", "حضّري طبقًا", 1],
  harvest: ["🍓", "اجمعي محصولًا", 1],
  sell: ["🪙", "بيعي غرضًا", 1],
  drinks: ["☕", "قدّمي مشروبًا", 1],
  desserts: ["🍰", "قدّمي حلوى", 1],
  decorate: ["🎨", "جدّدي ديكور الغرفة", 1],
};
export function tasks() {
  const rotate = [
    "wash",
    "shell",
    "decorate",
    "sell",
    s.unlocked.cafe ? "drinks" : "shell",
    s.unlocked.dessert ? "desserts" : "wash",
  ];
  const special = (s.daily.assignment ??= Object.keys(duties).indexOf(
    rotate[(s.day - 1) % rotate.length],
  ));
  return [
    "mail",
    s.day % 2 ? "eat" : "cook",
    Object.keys(duties)[special] ?? "wash",
    s.day % 2 ? "harvest" : "eat",
  ].map((id) => {
    const [icon, title, total] = duties[id],
      count = Math.min(total, s.daily[id] || 0);
    return {
      id,
      icon,
      title,
      total,
      count,
      complete: count >= total,
      claimed: !!s.daily["claimed" + id],
    };
  });
}
export function claimDaily(id: string) {
  const goal = tasks().find((g) => g.id === id);
  if (!goal?.complete || goal.claimed) return "";
  s.daily["claimed" + id] = 1;
  earn(6);
  s.crystals++;
  return "+" + coins(6) + " · 💎 +1";
}
const letters = [
  [
    "جدّتكِ",
    "أصبح بيت الورد لكِ! وضعتُ في الظرف بذور فراولة وبصلتين من التوليب. اسقيها، واتركي لي أوّل قطعة من كيكتكِ.",
    "Berry seed",
  ],
  [
    "لوز",
    "تذكّرتكِ حين فتحت نافذتي على رائحة الخبز. أرسلت لكِ عسلًا ليحلو صباحكِ.",
    "Honey",
  ],
  [
    "بندق",
    "أتذكّرين حين كنّا نبحث عن أصداف عند البركة؟ مررتُ بها اليوم، وقطفتُ لكِ زهرة.",
    "Tulip",
  ],
  [
    "جدّتكِ",
    "البيت يكبر باللحظات الصغيرة. ضعي أصيصًا قرب النافذة وراقبي الشمس تدخل صباحًا.",
    "Sunflower seed",
  ],
  [
    "مشمش",
    "أجرّب وصفة للشوكولاتة هذا الأسبوع. احتفظتُ لكِ بقليل من الكاكاو، فماذا ستخبزين؟",
    "Cocoa",
  ],
  [
    "ليلى",
    "أودّ أن نزيّن مشغل الهدايا معًا. إليكِ وردة جورية لإكليلكِ الأول.",
    "Rose",
  ],
  [
    "نور",
    "أحبّ ألوان حديقتكِ! جرّبي زراعة الجزر بجانب الأزهار، فهو لذيذ في الكيك.",
    "Carrot seed",
  ],
];
export function letter() {
  const first = !s.done.mail;
  const [from, body, gift] =
    letters[first ? 0 : 1 + (Math.max(0, s.day - 2) % (letters.length - 1))];
  if (s.mailDay !== s.day) {
    s.mailDay = s.day;
    s.daily.mail = 1;
    s.daily.firstLetter = +first;
    if (!first) give(gift);
  }
  const index = s.daily.firstLetter ? letters[0] : [from, body, gift];
  return {
    from: index[0],
    body: index[1],
    gift: s.daily.firstLetter ? "3 بذور فراولة · 2 بصلة توليب" : item(index[2]),
  };
}
export function morning() {
  for (const task of tasks())
    if (task.complete && !task.claimed) claimDaily(task.id);
  s.daily = {};
  s.day++;
  s.fridge.Milk = (s.fridge.Milk || 0) + 1;
  s.energy = 100;
  s.hunger = Math.max(32, s.hunger - 12);
  s.sleeping = false;
  s.time = 480;
}
