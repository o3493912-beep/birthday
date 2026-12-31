import { foodPicture } from "./foodArt";
import { s, spend, record, give } from "./state";
import { modal, button as btn, toast, hud } from "./ui";
import { coins } from "./arabic";
import { fx } from "./audio";
export const periods = ["فطور", "غداء", "عشاء"];
export const period = () => (s.time < 720 ? 0 : s.time < 1080 ? 1 : 2);
export const hungryLine = () =>
  "أنا جائعة… لازم " + ["أفطر", "أتغدّى", "أتعشّى"][period()] + "!";
export const dishes = [
  [
    ["لبنة وزيتون", 3, 22, "🫒"],
    ["بيض وخبز", 6, 45, "🍳"],
    ["فطور المزرعة", 13, 100, "🥪"],
  ],
  [
    ["سلطة الحديقة", 4, 25, "🥗"],
    ["يخنة الخضار", 8, 55, "🍲"],
    ["سمك مشوي", 15, 100, "🐟"],
  ],
  [
    ["شوربة العدس", 3, 22, "🥣"],
    ["شطيرة الجبن", 6, 42, "🥙"],
    ["معكرونة بالخضار", 12, 100, "🍝"],
  ],
]
  .flat()
  .map(([name, cost, fill, icon], i) => ({
    name: String(name),
    cost: +cost,
    fill: +fill,
    icon: String(icon),
    slot: Math.floor(i / 3),
    id: "meal" + i,
  }));
export const mealInfo = (id: string) => dishes.find((d) => d.id === id);
export function foodPanel(market = false, tab = period()) {
  if (!market) tab = period();
  const tabs = periods
    .map((p, i) =>
      btn(
        "pantry:" + i,
        ["🌤️", "☀️", "🌙"][i] + "<small>" + p + "</small>",
        !market || i === tab,
      ).replace(
        'class="action"',
        'class="action ' + (i === tab ? "chosen" : "") + '"',
      ),
    )
    .join("");
  const cards = dishes
    .filter((d) => d.slot === tab)
    .map((d) => {
      const n = s.pantry[d.id] || 0;
      return (
        '<section class="tile"><i>' +
        foodPicture(dishes.indexOf(d)) +
        "</i><b>" +
        d.name +
        "</b><small>🍴 " +
        (d.fill === 100 ? "شبع كامل" : "+" + d.fill) +
        " · لديكِ " +
        n +
        "</small>" +
        (market
          ? btn("foodBuy:" + d.id, coins(d.cost), s.money < d.cost)
          : btn("serveMeal:" + d.id, n ? "إلى المائدة" : "غير متوفر", !n)) +
        "</section>"
      );
    })
    .join("");
  modal(
    market ? "سوق الطعام" : "طعام سما",
    "bag",
    '<div class="strip">' +
      btn(
        market ? "fridge" : "pantry:" + period(),
        market ? "🧊 الثلاجة" : "🛒 السوق",
      ) +
      "<strong>" +
      coins(s.money) +
      "</strong><b>🍴 " +
      Math.ceil(s.hunger) +
      '/100</b></div><div class="catalogue"><aside>' +
      tabs +
      '</aside><section class="tiles">' +
      cards +
      "</section></div>",
  );
}
export function purchaseMeal(id: string) {
  const meal = mealInfo(id);
  if (!meal || !spend(meal.cost)) return;
  s.pantry[id] = (s.pantry[id] || 0) + 1;
  fx("pick");
  foodPanel(true, meal.slot);
  hud();
  toast("حفظتُ " + meal.name + " في الثلاجة");
}
export function stove() {
  modal(
    "موقد البيت",
    "home",
    '<div class="tiles">' +
      periods
        .map(
          (p, i) =>
            '<section class="tile"><i>' +
            foodPicture(i * 3 + 1) +
            "</i><b>" +
            dishes[i * 3 + 1].name +
            "</b><small>" +
            ["بيضة + طحين", "جزرة + طماطم", "حليب + طحين"][i] +
            "</small>" +
            btn("prepare:" + i, "حضّري " + p) +
            "</section>",
        )
        .join("") +
      "</div>" +
      btn("ingredients", "🧺 المؤونة والمكوّنات"),
  );
}
export function prepareMeal(index: number) {
  const recipe = [
    ["Egg", "Flour"],
    ["Carrot", "Tomato"],
    ["Milk", "Flour"],
  ][index];
  if (!recipe || recipe.some((k) => !s.bag[k] && !s.fridge[k])) {
    toast("ينقصني بعض المكوّنات");
    return false;
  }
  for (const k of recipe)
    if (s.fridge[k]) s.fridge[k]--;
    else give(k, -1);
  const meal = dishes[index * 3 + 1];
  s.pantry[meal.id] = (s.pantry[meal.id] || 0) + 1;
  record("cook");
  fx("mix");
  toast(meal.name + " جاهز في الثلاجة");
  return true;
}
