import { s, give, spend } from "./state";
import { coins, item } from "./arabic";
import { pic } from "./cards";
import { button as btn, modal, toast, closeMenu } from "./ui";
import { fx } from "./audio";
import { chapter } from "./lanterns";

const plans = [
  {
    key: "mill",
    name: "🌾 طاحونة الريح",
    goal: 2,
    cost: 45,
    gems: 1,
    items: ["Egg", "Carrot"],
    perk: "تنمو كل المزروعات أسرع بربع الوقت، وتحصلين على طحين كل صباح.",
  },
  {
    key: "hive",
    name: "🐝 منحل الزهور",
    goal: 4,
    cost: 70,
    gems: 2,
    items: ["Tulip", "Sunflower", "Rose"],
    perk: "عسل مجاني كل صباح وقطف مضاعف في البستان.",
  },
  {
    key: "stage",
    name: "🎻 مسرح القمر",
    goal: 6,
    cost: 100,
    gems: 3,
    items: ["Wool", "Shell", "Honey cake"],
    perk: "بعد تدريب الموسيقى، كل طلب في المحلّين يربح 8 Coins إضافية حتى النوم.",
  },
];
export function works(key: string, celebrate: () => void) {
  const [, id, confirm] = key.split(":");
  const plan = plans.find((p) => p.key === id);
  if (!plan) {
    modal(
      "عمارة القرية",
      "home",
      plans
        .map(
          (p) =>
            '<section class="hamper"><strong>' +
            p.name +
            "</strong><p>" +
            p.perk +
            "</p>" +
            btn(
              "build:" + p.key,
              s.garden[p.key] ? "اكتمل البناء ✓" : "مخطط البناء",
            ) +
            "</section>",
        )
        .join(""),
    );
    return;
  }
  const { cost, gems, items, name, goal, perk } = plan;
  const owned = !!s.garden[id];
  const ready =
    !owned &&
    chapter() >= goal &&
    s.money >= cost &&
    s.crystals >= gems &&
    items.every((k) => s.bag[k] > 0);
  if (confirm === "yes" && ready && s.place === "square" && spend(cost)) {
    s.crystals -= gems;
    items.forEach((k) => give(k, -1));
    s.garden[id] = 1;
    closeMenu();
    celebrate();
    fx("unlock");
    toast("اكتمل بناء " + name);
    return;
  }
  modal(
    name,
    "home",
    '<section class="hamper"><p>' +
      perk +
      "</p>" +
      (owned
        ? "<b>اكتمل البناء ✓</b>" +
          btn(
            "travel:" +
              (
                { stage: "annex", mill: "garden", hive: "orchard" } as Record<
                  string,
                  string
                >
              )[id],
            "استفيدي من المشروع",
          )
        : "<strong>🏮 " +
          Math.min(goal, chapter()) +
          " / " +
          goal +
          " · " +
          coins(cost) +
          " · 💎 " +
          gems +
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
          (s.place === "square"
            ? btn("build:" + id + ":yes", "ابني الآن واستهلكي المواد", !ready)
            : btn("travel:square", "توجّهي إلى الساحة للبناء"))) +
      btn("build", "باقي المشاريع") +
      "</section>",
  );
}
