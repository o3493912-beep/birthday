import {
  group,
  bake,
  box,
  rod,
  line,
  ball,
  tube,
  cream,
  teal,
  gold,
  pink,
  wood,
  leaf,
  dark,
  PI,
  type Obj,
} from "./art";
import { bloom, sprig } from "./gardenArt";
import { type Area, bedCenter } from "./world";
import { s, spend } from "./state";
import { fx } from "./audio";
import { num, coins } from "./arabic";
import { modal, row, button, toast, closeMenu } from "./ui";

const lamps = [
  [-2.29, 3.589],
  [1.612, 5.44],
  [-1.269, 7.878],
  [2.411, 8.287],
];
const archX = 4.52,
  archZ = 0.616,
  span = 1.245;
const supports: Record<string, number[][]> = {
  lamps,
  arch: [
    [archX - span, archZ],
    [archX + span, archZ],
  ],
};

function roseArch(parent: Obj) {
  const frame = group(parent, archX, 0, archZ);
  const r = span,
    y = 1.702;
  for (const side of [-1, 1]) {
    const x = r * side;
    box(frame, cream, x, y * 0.5, 0, 0.144, y, 0.169, 0.021);
    box(frame, wood, x, 0.164, 0, 0.276, 0.328, 0.318, 0.032);
    for (let j = 0; j < 12; j++) {
      const a = j * 1.95;
      sprig(
        frame,
        j % 2 ? "#99c438" : leaf,
        x + 0.112 * Math.sin(a),
        0.34 + 0.134 * j,
        0.09 * Math.cos(a),
        0.086,
        0.181,
        0.09,
      ).rotation.z = a;
      if (j % 4 === 0)
        bloom(frame, x + 0.035 * side, 0.33 + j * 0.134, 0.156, pink, 0.121);
    }
  }
  const rail = Array.from({ length: 13 }, (_, i) => [
    Math.cos((PI * i) / 12) * r,
    y + 0.89 * Math.sin((PI * i) / 12),
    0,
  ]);
  tube(frame, cream, 0.112, ...rail);
  for (let i = 0; i < 30; i++) {
    const a = (i * PI) / 29,
      x = r * Math.cos(a),
      h = y + 0.89 * Math.sin(a);
    ball(
      frame,
      i % 2 ? "#89bd39" : "#72aa4e",
      x,
      h,
      0.08,
      0.15,
      0.126,
      0.106,
      true,
    );
    if (i % 2 === 1)
      bloom(
        frame,
        x,
        h + 0.049 * Math.cos(i),
        0.188,
        i % 3 ? pink : cream,
        0.17,
      );
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.249,
      h = y + 0.317 + 0.316 * x * x;
    if (i > -4)
      line(
        frame,
        dark,
        [x - 0.249, y + 0.317 + 0.316 * (x - 0.249) ** 2, 0],
        [x, h, 0],
        0.015,
      );
    ball(frame, gold, x, h - 0.041, 0, 0.053, 0.073, 0.051, true);
  }
  bake(frame);
  return frame;
}

function pathLights(parent: Obj) {
  const g = group(parent);
  for (const [x, z] of lamps) {
    const lamp = group(g, x, 0, z);
    rod(lamp, teal, 0, 0.089, 0, 0.117, 0.178, 0.208, 8);
    rod(lamp, dark, 0, 0.376, 0, 0.041, 0.56, 0.067, 8);
    rod(lamp, teal, 0, 0.613, 0, 0.193, 0.062, 0.134, 6);
    rod(lamp, "#ffef94", 0, 0.771, 0, 0.164, 0.267, 0.124, 6);
    rod(lamp, teal, 0, 0.971, 0, 0.056, 0.153, 0.245, 6);
    ball(lamp, gold, 0, 1.057, 0, 0.059, 0.061, 0.061, true);
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3,
        u = Math.sin(a),
        v = Math.cos(a);
      line(
        lamp,
        dark,
        [0.13 * u, 0.605, 0.13 * v],
        [0.169 * u, 0.923, 0.169 * v],
        0.014,
      );
    }
  }
  const mesh = bake(g)!;
  // Keep the glass luminous after dusk without a real-time light per lantern.
  const rgb = mesh.geometry.getAttribute("color");
  for (let i = 0; i < rgb.count; i++)
    if (rgb.getY(i) > 0.65 && rgb.getX(i) > 0.85)
      rgb.setXYZ(i, 2.72, 1.69, 0.56);
  return g;
}

export function syncDecor(a: Area) {
  for (const [key, model] of [
    ["arch", roseArch],
    ["lamps", pathLights],
  ] as const) {
    if (!s.garden[key]) continue;
    const node = (a.root.userData[key] ??= model(a.root));
    const visible = s.garden[key] === 1;
    if (node.userData.active === visible) continue;
    node.userData.active = node.visible = visible;
    if (visible) {
      for (const [x, z] of supports[key]) {
        a.walls.push({ id: key, name: "", node, x, z, w: 0.3, d: 0.3 });
      }
    } else {
      a.walls = a.walls.filter((w) => w.node !== node);
    }
  }
}
const upgrades: {
  [key: string]: { cost: number; title: string; where: string };
} = {
  lamps: { cost: 12, title: "فوانيس صغيرة", where: "على جانبي الممرّ" },
  arch: { cost: 16, title: "قوس الورد", where: "خلف أحواض الزرع" },
  meadow: {
    cost: 65,
    title: "أربعة أحواض في المرج",
    where: "بعد توسعة الحديقة ويوم رعاية",
  },
  expansion: { cost: 25, title: "حوضان إضافيّان", where: "مساحة أوسع للزراعة" },
};
const shades = ["خشبي", "نعناعي", "وردي"];
export function gardenMenu() {
  let body = "<em>رصيدك " + coins(s.money) + "</em><div class=tiles>";
  for (const [key, { cost, title, where }] of Object.entries(upgrades)) {
    const bought = s.garden[key];
    const locked = key === "meadow" && (s.plots.length < 6 || !s.done.care);
    const control =
      bought && (key === "expansion" || key === "meadow")
        ? "<em>تمّت التوسعة</em>"
        : button(
            "garden:" + key,
            bought ? (bought === 1 ? "إخفاء" : "إظهار") : coins(cost),
            locked || (!bought && s.money < cost),
          );
    body +=
      '<section class="tile"><i>' +
      (
        { meadow: "🌾", arch: "🌹", expansion: "🪴", lamps: "🏮" } as Record<
          string,
          string
        >
      )[key] +
      "</i><b>" +
      title +
      "</b><small>" +
      where +
      "</small>" +
      control +
      "</section>";
  }
  body +=
    '</div><p>لون الأحواض</p><div class="tiles">' +
    shades
      .map((label, i) =>
        button(
          "garden:palette" + i,
          '<i style="background:' +
            ["#ac7748", "#70b59b", "#d98894"][i] +
            ';width:54px;border-radius:16px"></i>' +
            label,
          (s.garden.palette || 0) === i,
        ),
      )
      .join("") +
    "</div>";
  body += button("shop", "شراء بذور");
  modal("حديقتي", "home", body);
}
export function upgrade(
  key: string,
  act: (name: string, time?: number) => void,
) {
  if (key.startsWith("palette")) {
    s.garden.palette = +key.slice(7);
    fx("place");
    toast("لون الأحواض الآن " + shades[s.garden.palette]);
  } else {
    const option = upgrades[key];
    if (!option) return;
    if (
      s.place === "garden" &&
      s.garden[key] !== 1 &&
      supports[key]?.some(
        ([x, z]) => Math.abs(x - s.x) < 0.47 && Math.abs(z - s.z) < 0.47,
      )
    ) {
      toast("ابتعدي خطوة عن موقع الزينة ثم حاولي مجددًا.");
      fx("error");
      return;
    }
    const plots =
      key === "meadow" ? [6, 7, 8, 9] : key === "expansion" ? [4, 5] : [];
    if (plots.length) {
      if (s.plots.length !== plots[0] || (key === "meadow" && !s.done.care))
        return;
      if (
        plots.some((i) => {
          const p = bedCenter(i);
          return Math.abs(p.x - s.x) < 1.3 && Math.abs(p.z - s.z) < 1.3;
        })
      ) {
        toast("ابتعدي عن موقع الأحواض الجديدة");
        return;
      }
    }
    if (s.garden[key]) {
      s.garden[key] = s.garden[key] === 1 ? 2 : 1;
      fx("place");
      toast(
        (s.garden[key] === 1 ? "ظهرت الزينة" : "حُفظت الزينة") +
          " · " +
          option.title,
      );
    } else {
      if (!spend(option.cost)) {
        fx("error");
        toast("رصيدك لا يكفي");
        return;
      }
      s.garden[key] = 1;
      for (const i of plots) s.plots[i] = { crop: "", water: 0 };
      act("cheer");
      fx("unlock");
      toast(
        plots.length
          ? "أصبح لديكِ " + num(s.plots.length) + " أحواض للزراعة!"
          : "إضافة جديدة لحديقتك · " + option.title,
      );
    }
  }
  closeMenu();
}
