import { bindDrag } from "./kitchen";
import { s, spend, give, earn } from "./state";
import { button as btn, modal, toast, closeMenu } from "./ui";
import { coins, item } from "./arabic";
import { fx } from "./audio";

import { pic, swatch } from "./cards";
let store = false;
const options: Record<string, [string, number, ...string[]]> = {
  dress: ["فساتين", 0, "خشخاش", "فيروز", "خزامى"],
  hair: ["الشعر", 18, "ضفيرتان", "كعكتان", "قصير"],
  dye: ["الصبغة", 12, "بني", "أسود", "عسلي", "توتي"],
  cut: ["الملابس", 22, "فستان", "جينز", "تنّورة"],
  top: ["كنزات",10,"كريمي","ليموني","سماوي","وردي","توتي","صنوبر","ليلك","كاكاو","جليد","عسلي","نبيذي","نيلي"],
  scarf:["أوشحة",8,"كرزي","عسل","ثلجي","توت","نعناع","سماء","خوخ","قرفة","ليلك","غابة","زهري","كحلي"],
  shoe: ["الحذاء", 9, "بني", "نعناعي", "وردي","كحلي","ثلجي","كرزي","موكا","سماوي","برقوق","أخضر","عسلي","أسود"],
  hat: ["القبعة", 14, "بلا قبعة", "عسل","نعناع","توت","كريمي","وردي","جليد","قهوة","ليلك","صنوبر","خوخي","ليلي"],
  glasses: ["النظّارة", 8, "بلا نظّارة", "مستديرة"],
  bag: ["الحقيبة", 16, "بلا حقيبة", "عسلي", "ورد"],
  fabric: ["القماش", 15, "الأصلي", "بحري", "زهري", "مشمشي"],
  pattern: ["التطريز", 20, "سادة", "أقحوان"],
};
export function fitting(key: string, preview: (look: typeof s.look) => void) {
  const [action, part = "hair", choice] = key.split(":");
  if (action === "styleShop" || action === "closet" || action === "display")
    store = s.place === "boutique" || s.place === "studio";
  if (action === "collection") store = false;
  if (action === "catalog") store = true;
  const [, price, ...names] = options[part];
  const i =
    choice === undefined
      ? part === "dress"
        ? s.outfit
        : s.look[part] || 0
      : +choice;
  const code = part + i,
    paid = !i || !price || s.owned[code];
  if (action === "wear") {
    const woven = ["fabric", "pattern"].includes(part);
    if (!paid && woven && (s.place !== "studio" || !s.bag.Wool)) return;
    if (!paid && !spend(price)) return;
    if (!paid && woven) give("Wool", -1);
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
    ...(part === "dress"
      ? { cut: 0, fabric: 0 }
      : part === "pattern" || part === "fabric"
        ? { cut: 0 }
        : {}),
    [part]: i,
  });
  const tabs = Object.entries(options)
    .filter(
      ([k]) =>
        s.place === "studio" ||
        !["fabric", "pattern"].includes(k) ||
        Object.keys(s.owned).some((c) => c.startsWith(k)),
    )
    .map(([k, [name]]) =>
      btn("look:" + k, "<span>" + pic(k) + "</span>" + name, k === part),
    )
    .join("");
  const forSale =
    store &&
    (s.place === "studio" || !["fabric", "pattern"].includes(part)) &&
    price > 0 &&
    names.some((_, j) => j > 0 && !s.owned[part + j]);
  const cards = names
    .map((name, j) => {
      const have = !j || !price || !!s.owned[part + j];
      if (forSale ? have : !have) return "";
      return btn(
        "look:" + part + ":" + j,
        "<i>" +
          swatch(part, j) +
          "</i>" +
          name +
          (have
            ? '<small class="mine">✓ ملككِ'
            : '<small class="price">' + coins(price)) +
          "</small>",
        j === i,
      );
    })
    .join("");
  modal(
    store ? "دار الأزياء" : "خزانة سما",
    "face",
    '<section class="fitting"><nav class="categories">' +
      tabs +
      '</nav><section class="choices">' +
      cards +
      "</section><footer>" +
      btn(
        (store ? "collection:" : "catalog:") + part,
        store ? "👗 خزانتي" : "🛍️ المتجر",
      ) +
      (forSale && paid
        ? '<strong class="choose">اختاري قطعة لتجربتها</strong>'
        : btn(
            part === "dress" ? "dress:" + i : "wear:" + part + ":" + i,
            paid
              ? "ارتداء"
              : "شراء وارتداء · " +
                  coins(price) +
                  (["fabric", "pattern"].includes(part) ? " + 🧶 1" : ""),
            !paid &&
              (s.money < price ||
                (["fabric", "pattern"].includes(part) && !s.bag.Wool)),
          )) +
      btn("close", "إلغاء") +
      "</footer></section>",
  );
  document
    .querySelector(".categories button:disabled")
    ?.scrollIntoView({ block: "nearest", inline: "center" });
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
  if (s.daily[k]) {
    modal(
      crafts[i],
      "shop",
      gift(i, 3) + "<p>سلّمتِ طلب اليوم، يعود الزبون غداً.</p>",
    );
    return;
  }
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
      s.daily[k] = 1;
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
