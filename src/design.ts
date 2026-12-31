import { s } from "./state";
import { modal, button as btn } from "./ui";
import { movable, type Layout } from "./home";
import { coins } from "./arabic";
import { furnishings } from "./menus";

const swatches = {
  style: [
    "المفروشات",
    ["خوخي", "بحري", "ليلكي"],
    ["#ff8580", "#6caedd", "#b281df"],
  ],
  wallpaper: [
    "نقشة الجدران",
    ["سادة", "معيّنات", "بتلات"],
    [
      "#f8dfa9",
      "radial-gradient(#fff 15%,transparent 16%) 0 0/14px 14px,#9ac5ac",
      "radial-gradient(ellipse 2px 5px,#df9c86 90%,transparent) 0 0/12px 16px,#ffe2cf",
    ],
  ],
  wallTone: [
    "لون الجدران",
    ["تلقائي", "مشمش", "نعناع", "ورد"],
    [
      "linear-gradient(45deg,#ffcb91,#94ddaf,#edafce)",
      "#ffe6ae",
      "#cbe6d2",
      "#f9c5bf",
    ],
  ],
  floor: [
    "الأرضية",
    ["بلوط", "جوز", "قيقب"],
    ["#e6a266", "#a96341", "#ffe1bb"],
  ],
  paint: [
    "طلاء القطعة",
    ["أصلي", "توت", "فيروز", "بنفسج"],
    ["#cc8048", "#fc728e", "#53b7ae", "#9673ce"],
  ],
} as const;
type Kind = keyof typeof swatches;
export type Draft =
  | { kind: Kind; index: number }
  | { kind: "furn"; id: string; position: Layout[string] };
export function chooser(kind: Kind, index: number): Draft {
  const [title, names, colors] = swatches[kind];
  modal(
    title,
    "home",
    '<section class="swatches">' +
      names
        .map((label, i) =>
          btn(
            "sample:" + kind + ":" + i,
            '<i style="background:' +
              colors[i] +
              '" class="' +
              kind +
              '"></i>' +
              label +
              (index === i ? " ✓" : ""),
            index === i,
          ),
        )
        .join("") +
      "</section>" +
      btn("apply", "تطبيق") +
      btn("close", "إلغاء"),
  );
  return { kind, index };
}
export function purchase(id: string, position: Layout[string]): Draft {
  modal(
    movable[id][0],
    "home",
    '<section class="swatches"></section>' +
      btn(
        "apply",
        s.storage[s.place + id]
          ? "إعادة إلى الغرفة"
          : "تأكيد الشراء · " + coins(furnishings[id]),
      ) +
      btn("close", "إلغاء"),
  );
  return { kind: "furn", id, position };
}
export function currentDesign(key: Kind, selected: string) {
  return key === "paint" ? s.paints[s.place + selected] || 0 : s[key];
}
