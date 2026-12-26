import { bindDrag } from "./kitchen";
import { s, spend, give, earn } from "./state";
import { button as btn, modal, toast, closeMenu } from "./ui";
import { coins, item } from "./arabic";
import { fx } from "./audio";

const options: Record<string, [string, number, ...string[]]> = {
  hair: ["الشعر", 18, "ضفيرتان", "كعكتان", "قصير"],
  dye: ["الصبغة", 12, "بني", "أسود", "عسلي", "توتي"],
  cut: ["الزيّ", 22, "فستان", "جينز", "تنّورة"],
  top: ["البلوزة", 10, "كريمي", "ليموني", "سماوي", "وردي"],
  shoe: ["الحذاء", 9, "بني", "نعناعي", "وردي", "كحلي"],
  hat: ["القبعة", 14, "بلا قبعة", "قشّ", "ربيع"],
  glasses: ["النظّارة", 8, "بلا نظّارة", "مستديرة"],
  bag: ["الحقيبة", 16, "بلا حقيبة", "عسلي", "ورد"],
  fabric: ["القماش", 15, "الأصلي", "بحري", "زهري", "مشمشي"],
  pattern: ["التطريز", 20, "سادة", "أقحوان"],
};
export function fitting(key: string, preview: (look: typeof s.look) => void) {
  const [action, part = "hair", choice] = key.split(":");
  const [title, price, ...names] = options[part];
  const i = choice === undefined ? s.look[part] || 0 : +choice;
  const code = part + i,
    paid = !i || s.owned[code];
  if (action === "wear") {
    if (!paid && !spend(price)) return;
    if (part === "pattern" || part === "fabric") s.look.cut = 0;
    s.look[part] = i;
    s.owned[code] = 1;
    fx("unlock");
    closeMenu();
    toast("حُفظ اختياركِ في الخزانة");
    return;
  }
  preview({
    ...s.look,
    ...(part === "pattern" || part === "fabric" ? { cut: 0 } : {}),
    [part]: i,
  });
  const tabs = Object.entries(options)
    .filter(
      ([k]) =>
        s.place === "studio" ||
        !["fabric", "pattern"].includes(k) ||
        Object.keys(s.owned).some((c) => c.startsWith(k)),
    )
    .map(([k, [name]]) => btn("look:" + k, name, k === part))
    .join("");
  modal(
    title,
    "face",
    '<section class="fitting"><div>' +
      tabs +
      "</div><div>" +
      names
        .map((name, j) => btn("look:" + part + ":" + j, name, i === j))
        .join("") +
      "</div>" +
      btn(
        "wear:" + part + ":" + i,
        paid ? "ارتداء" : "شراء وارتداء · " + coins(price),
        !paid && s.money < price,
      ) +
      "</section>",
  );
}
export const flowers = ["Rose", "Tulip", "Sunflower"];
export const crafts = ["إكليل الورد", "بطاقة توليب", "سلة الشمس"];
function gift(i: number, stage: number) {
  const color = ["#ed5f72", "#ec8bc2", "#ffbc32"][i];
  const frame = [
    '<circle cx="105" cy="75" r="49" fill="none" stroke="#68954b" stroke-width="11"/>',
    '<rect x="36" y="19" rx="8" width="138" height="111" fill="#ffd7d6"/><rect x="43" y="25" rx="4" width="124" height="99" fill="#fff8e5"/>',
    '<path d="M47 75Q105 -51 163 75" fill="none" stroke-width="7"/><path fill="#de9252" d="M30 69H180L155 123H55Z"/><path d="M39 89H171M47 106H163"/>',
  ][i];
  const blooms = Array.from(
    { length: stage >= 2 ? (i ? 5 : 10) : stage },
    (_, j) => {
      const a = j * 0.6283,
        x = i
          ? 105 + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 24
          : 105 + 49 * Math.sin(a),
        y = i ? 66 - (j % 2) * 12 : 75 - 49 * Math.cos(a);
      return (
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')" fill="' +
        color +
        '" stroke-width="1.2">' +
        [0, 60, 120, 180, 240, 300]
          .map(
            (r) =>
              '<ellipse cy="-9" rx="6" ry="8" transform="rotate(' + r + ')"/>',
          )
          .join("") +
        '<circle r="6" fill="#ffe3a1"/></g>'
      );
    },
  ).join("");
  return (
    '<svg width="210" viewBox="0 0 210 150" stroke="#985734" stroke-width="3">' +
    frame +
    blooms +
    (stage === 3
      ? '<path fill="#e9466b" d="M105 117Q55 75 75 132L105 117Q155 75 135 132Z"/><circle cx="105" cy="117" r="9" fill="#ffba44"/>'
      : "") +
    "</svg>"
  );
}
export function workshop(
  i: number,
  advance: boolean,
  act: (a: string) => void,
) {
  const k = "work" + i,
    flower = flowers[i],
    price = 19 + i * 3;
  let stage = s.business[k] || 0;
  if (advance) {
    if (!stage) {
      if (!s.bag[flower]) return;
      give(flower, -1);
    }
    s.business[k] = stage = (stage + 1) % 4;
    act("reach");
    fx(stage ? "place" : "reward");
    if (!stage) {
      earn(price);
      closeMenu();
      toast("+" + coins(price));
      return;
    }
  }
  modal(
    crafts[i],
    "shop",
    '<div id="gift" class="handwork">' +
      gift(i, stage) +
      "</div>" +
      btn(
        "work:" + i,
        [
          "اختاري زهرة · " + item(flower),
          "رتّبي الأزهار",
          "اربطي الشريط",
          "بيع · " + coins(price),
        ][stage],
        !stage && !s.bag[flower],
      ) +
      (!stage && !s.bag[flower] ? btn("travel:orchard", "إلى البستان") : ""),
  );
  if (stage < 3)
    document
      .querySelectorAll<HTMLButtonElement>(".handwork+button:enabled")
      .forEach(bindDrag);
}
