import {
  group,
  ball,
  box,
  rod,
  ring,
  arch,
  bake,
  daisy,
  PI,
  wood,
  cream,
  gold,
  dark,
  pink,
  teal,
  ao,
  pot,
  line,
  tube,
  pick,
  Obj,
} from "./art";
import {hearth,festiveLights} from "./winter";
import { displays } from "./displays";
import { area, add } from "./world";
import { windowBox } from "./cottage";
export type Layout = Record<string, [number, number, number]>;
export const movable: Record<string, [string, number, number]> = {
  bed: ["سرير الأزهار", 2, 3.16],
  night: ["مصباح القراءة", 1, 1],
  closet: ["خزانة الملابس", 1.75, 0.94],
  table: ["طاولة الفطور", 1.73, 1.62],
  seat1: ["كرسي السفرة", 0.75, 0.77],
  seat2: ["كرسي السفرة", 0.75, 0.77],
  sofa: ["أريكة مخملية", 2.33, 1.19],
  rug: ["سجادة الأقحوان", 1.8, 1.8],
  fern: ["أصيص ورد", 0.78, 0.78],
  clock: ["ساعة البندول", 0.7, 0.59],
  seat3: ["مقعد الخوخ", 0.75, 0.77],
  shelf: ["مكتبة", 1.46, 0.67],
};
export const layout: Layout = {
  bed: [-4.18, -2.18, 0],
  night: [-2.56, -3.27, 0],
  closet: [-1.036, -3.35, 0],
  table: [-2.6, 1.61, 0],
  seat1: [-4.01, 1.61, 1],
  seat2: [-1.19, 1.61, 3],
  sofa: [3.86, 1.56, 3],
};
const oak = "#cc8048",
  mint = "#60bfb1",
  pine = "#874c38";
function legs(g: Obj, x: number, z: number, h: number) {
  for (const s of [-1, 1])
    for (const a of [-1, 1]) rod(g, pine, x * s, h / 2, z * a, 0.084, h, 0.054);
}
function cushion(p: Obj, x: number, y: number, z: number, c: string) {
  const g = group(p, x, y, z);
  box(g, c, 0, 0, 0, 0.646, 0.594, 0.246, 0.121);
  daisy(g, 0, 0, 0.131, cream, 0.136).rotation.x = 0;
  return g;
}
function cabinet(
  g: Obj,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
) {
  box(g, wood, x, y, z, w, h, d, 0.04);
  for (const s of [-1, 1]) {
    box(
      g,
      c,
      x + s * w * 0.245,
      y,
      z + d * 0.51,
      w * 0.475,
      h - 0.09,
      0.084,
      0.029,
    );
    box(
      g,
      c,
      x + s * w * 0.245,
      y,
      z + d * 0.54 + 0.018,
      w * 0.475 - 0.108,
      h - 0.245,
      0.063,
      0.028,
    );
    ball(g, gold, x + s * 0.113, y, z + d * 0.59 + 0.068, 0.054);
  }
}
export function home(
  items: Layout,
  style: number,
  paper = 0,
  planks = 0,
  place = "home",
  paints: Record<string, number> = {},
  tone = 0,
) {
  const a = area(),
    p = a.root;
  const big = (a.expanded = place === "home"),
    extra = big ? 2.5 : 0;
  const fabric = [pink, "#6caedd", "#b281df"][style],
    wall = ["#ffe6ae", "#cbe6d2", "#f9c5bf"][
      tone ? tone - 1 : (style + paper) % 3
    ];
  const lawn = group(p);
  box(lawn, "#95c75c", 0, -0.578, 0, 42, 0.06, 42);
  for (let j = 0; j < 92; j++) {
    const a = j * 2.4,
      x = Math.sin(a) * (big ? 10 : 7.4),
      z = Math.cos(a) * (big ? 8 : 6.15) + (big ? 1.5 : 0);
    ball(
      lawn,
      j % 2 ? "#83bc42" : "#67a641",
      x,
      -0.49,
      z,
      0.81,
      0.94,
      0.741,
      true,
    );
    daisy(lawn, x, 0.411, z, j % 3 ? cream : pink, 0.186);
  }
  bake(lawn, false);
  const floor = group(p);
  if (place === "orchard") {
    box(floor, "#9ac661", 0, -0.1, 0, 11.3, 0.2, 8);
    for (let j = 0; j < 15; j++)
      rod(
        floor,
        j % 2 ? "#ffdfab" : "#f7c995",
        Math.sin(j * 1.52) * 0.32,
        0.022,
        3.22 - j * 0.34,
        0.394,
        0.039,
        0.418,
        9,
      );
    for (let j = 0; j < 92; j++) {
      const x = Math.sin(j * 2.36) * (1.52 + (j % 5) * 0.81),
        z = Math.cos(j * 0.47) * 3.62;
      daisy(floor, x, 0.057, z, j % 2 ? cream : gold, 0.088).rotation.x =
        -PI / 2;
    }
  } else
    for (let j = 0; j < (big ? 22 : 16); j++)
      for (let i = -3; i <= 4; i++) {
        const x = i * 2.8 - (j % 2) * 1.4,
          l = Math.max(-5.65 - extra, x - 1.4),
          r = Math.min(5.65 + extra, x + 1.4);
        if (r > l)
          box(
            floor,
            planks === 2
              ? pick(["#fbe4bc", "#ffdfbb", "#fad6aa"])
              : planks === 1
                ? pick(["#c38357", "#bd764c", "#be8054"])
                : pick(["#e6a266", "#ecac72", "#eda667", "#f2b879"]),
            (l + r) / 2,
            -0.094,
            j * 0.5 - 3.75,
            r - l - 0.009,
            0.185,
            0.495,
            0.012,
          );
      }
  box(
    floor,
    wood,
    0,
    -0.314,
    big ? 1.5 : 0,
    11.45 + 2 * extra,
    0.38,
    big ? 11.23 : 8.23,
    0.069,
  );
  if (place !== "orchard" && place !== "annex")
    for (const [x, z, r, c] of [
      [-2.6, 1.61, 1.956, "#e47852"],
      [2.984, 1.54, 1.81, mint],
      [-4, -1.316, 1.311, fabric],
    ] as const) {
      rod(floor, c, x, 0.012, z, r, 0.019, r, 48);
      for (const rad of [0.84, 0.914])
        ring(floor, cream, x, 0.022, z, r * rad, 0.022);
      for (let i = 0; i < 28; i++)
        ball(
          floor,
          cream,
          x + Math.cos((i * PI) / 14) * r * 0.757,
          0.024,
          z + Math.sin((i * PI) / 14) * r * 0.757,
          0.044,
          0.009,
          0.044,
          true,
        );
    }
  bake(floor, false);
  const wallArt = group(p, -0.64, 2.898, -3.639);
  tube(
    wallArt,
    pine,
    0.014,
    [-4, 0.174, 0],
    [-2.2, -0.065, 0],
    [0, 0.159, 0],
    [2.055, -0.143, 0],
    [4, 0.139, 0],
  );
  for (let i = -12; i <= 12; i++) {
    const x = i * 0.329;
    ball(
      wallArt,
      i % 3 ? "#ffdb68" : "#fff6c9",
      x,
      0.137 * Math.cos(x * 1.535) - 0.026,
      0.012,
      0.061,
      0.086,
      0.061,
    );
  }
  bake(wallArt);
  const walls = [0, 1, 2, 3].map((i) => {
    const w = i % 2 ? (big ? 11.1 : 8.1) : 11.34 + 2 * extra,
      g = group(
        p,
        [0, 5.6 + extra, 0, -5.6 - extra][i],
        0,
        big ? [-4, 1.5, 7, 1.5][i] : [-4, 0, 4, 0][i],
      );
    g.rotation.y = (-i * PI) / 2;
    if (place === "orchard") {
      for (let j = -5; j <= 5; j++)
        box(g, cream, (j * w) / 11, 0.48, 0, 0.24, 0.96, 0.09, 0.044);
      for (const h of [0.32, 0.68]) box(g, wood, 0, h, 0, w, 0.12, 0.127);
      bake(g);
      return g;
    }
    box(g, wall, 0, 1.68, 0, w, 3.36, 0.147);
    for (let j = 0; j < w / 0.325; j++)
      box(
        g,
        style === 1 ? "#8ab6a1" : "#f4c187",
        j * 0.325 - w / 2 + 0.143,
        0.496,
        0.084,
        0.316,
        0.981,
        0.054,
        0.016,
      );
    for (const h of [0.127, 1.014, 3.298])
      box(g, cream, 0, h, 0.11, w, 0.135, 0.14, 0.026);
    if (paper)
      for (let j = 0; j < w / 0.65 - 1; j++)
        for (let k = 0; k < 4; k++) {
          const x = j * 0.65 - w / 2 + 0.36 + (k % 2) * 0.32,
            y = k * 0.55 + 1.336;
          if (paper === 1)
            box(g, "#fff0c7", x, y, 0.078, 0.067, 0.067, 0.012).rotation.z =
              PI / 4;
          else {
            ball(
              g,
              "#df9c86",
              x,
              y,
              0.077,
              0.033,
              0.062,
              0.009,
              true,
            ).rotation.z = 0.713;
            ball(
              g,
              "#df9c86",
              x + 0.074,
              y,
              0.077,
              0.033,
              0.062,
              0.009,
              true,
            ).rotation.z = -0.713;
          }
        }
    if (i !== 2)
      for (const s of [-1, 1])
        windowBox(g, s * (i === 0 ? 3.864 : 2.025), 2.058, 0.103, true);
    else {
      const door = group(g);
      door.name = "front-door";
      arch(door, oak, 0, 0, 0.09, 2.09, 2.87, 0.06);
      arch(door, teal, 0, 0, 0.163, 1.864, 2.74, 0.07);
      ball(door, gold, 0.705, 1.137, 0.294, 0.108);
      bake(door, false);
    }
    bake(g, false);
    if (i === 0) g.attach(wallArt);
    return g;
  });
  const exit = group(p, 0, 0, big ? 6.621 : 3.621);
  box(exit, "#bc7944", 0, 0.155, 0.388, 2.164, 0.326, 0.145, 0.047);
  for (const side of [-1, 1]) {
    rod(exit, oak, side * 1.041, 0.37, 0.38, 0.066, 0.733);
    ball(exit, gold, side * 1.041, 0.77, 0.38, 0.092);
  }
  box(exit, teal, 0, 0.038, 0, 1.98, 0.058, 0.682, 0.029);
  for (let i = -1; i <= 1; i++)
    daisy(exit, i * 0.516, 0.078, 0, cream, 0.164).rotation.x = -PI / 2;
  bake(exit);
  add(a, exit, "exit", "الخروج إلى الحديقة", 0, big ? 6.67 : 3.67, 0, 0, 1.38);
  if (place === "home") {
    const fridge = group(p, 0.898, 0, -3.329);
    box(fridge, mint, 0, 1.235, -0.14, 1.24, 2.464, 0.847, 0.109);
    box(fridge, "#daffff", 0, 0.883, 0.286, 1.125, 1.48, 0.062, 0.021);
    for (const y of [0.175, 0.698, 1.19]) {
      box(fridge, cream, 0, y, 0.373, 1.109, 0.053, 0.227);
      for (const x of [-0.32, -0.109, 0.104, 0.319]) {
        if (y === 0.698)
          ball(fridge, "#ffe3b9", x, y + 0.142, 0.38, 0.077, 0.115, 0.078);
        else {
          rod(
            fridge,
            y > 1 ? cream : gold,
            x,
            y + 0.156,
            0.365,
            0.073,
            0.27,
            0.079,
          );
          rod(fridge, y > 1 ? mint : pink, x, y + 0.314, 0.365, 0.051, 0.067);
        }
      }
    }
    const hinge = group(fridge, 0.594, 0, 0.526);
    hinge.name = "hinge";
    const panel = group(hinge, -0.594, 0, -0.526);
    for (const [y, h] of [
      [0.86, 1.603],
      [2.061, 0.748],
    ]) {
      box(
        y < 1 ? panel : fridge,
        "#96e1cc",
        0,
        y,
        0.526,
        1.229,
        h,
        0.224,
        0.093,
      );
      box(
        y < 1 ? panel : fridge,
        cream,
        -0.426,
        y + 0.113,
        0.703,
        0.076,
        0.377,
        0.09,
        0.032,
      );
    }
    daisy(fridge, 0.171, 2.096, 0.669, cream, 0.178).rotation.x = 0;
    bake(hinge);
    bake(fridge);
    add(a, fridge, "fridge", "الثلاجة", 0.898, -3.329, 1.24, 1.33);
    const oven = group(p, 2.154, 0, -3.34);
    box(oven, cream, 0, 0.603, 0, 1.186, 1.198, 1.13, 0.057);
    box(oven, pine, 0, 0.521, 0.551, 0.996, 0.715, 0.107, 0.048);
    box(oven, "#4b4747", 0, 0.478, 0.613, 0.863, 0.493, 0.047, 0.022);
    box(oven, gold, 0, 0.838, 0.668, 0.884, 0.068, 0.106, 0.025);
    for (let j = -1; j <= 1; j++)
      ball(oven, pink, 0.307 * j, 1.043, 0.582, 0.077, 0.077, 0.054);
    for (const s of [-1, 1])
      for (const j of [-1, 1])
        ring(oven, dark, s * 0.283, 1.211, j * 0.269, 0.19, 0.033);
    rod(oven, fabric, -0.261, 1.379, 0.254, 0.261, 0.327, 0.225);
    rod(oven, cream, -0.261, 1.561, 0.254, 0.28, 0.06);
    ball(oven, wood, -0.261, 1.635, 0.254, 0.076);
    for (const s of [-1, 1])
      ring(oven, pine, -0.261 + s * 0.244, 1.453, 0.254, 0.085, 0.025, false);
    bake(oven);
    add(a, oven, "oven", "الموقد", 2.154, -3.34, 1.186, 1.32);
    const kitchen = group(p, 4.093, 0, -3.382);
    for (const s of [-1, 1])
      cabinet(kitchen, s * 0.675, 0.565, 0, 1.349, 1.13, 1.069, mint);
    box(kitchen, cream, 0, 1.16, 0, 2.744, 0.134, 1.202, 0.038);
    box(kitchen, "#8faeb4", -0.308, 1.233, 0.122, 1.01, 0.049, 0.69, 0.024);
    tube(
      kitchen,
      gold,
      0.039,
      [-0.307, 1.219, -0.316],
      [-0.307, 1.677, -0.32],
      [-0.307, 1.727, 0.044],
      [-0.307, 1.569, 0.067],
    );
    pot(kitchen, 0.879, 1.23, 0);
    cabinet(kitchen, -1.95, 2.682, -0.251, 1.33, 0.882, 0.526, cream);
    bake(kitchen);
    for (let i = 0; i < 5; i++) {
      const dish = group(kitchen, -0.31, 1.28 + i * 0.045, 0.14);
      dish.name = "dirty" + i;
      rod(dish, cream, 0, 0, 0, 0.305, 0.043, 0.25);
      ring(dish, "#5fa5b9", 0, 0.022, 0, 0.27, 0.014);
      ball(dish, "#b46039", 0.08, 0.023, 0.084, 0.112, 0.012, 0.046);
      bake(dish);
    }
    add(a, kitchen, "sink", "حوض الجلي", 4.093, -3.382, 2.744, 1.202);
  } else if (place === "annex") {
    const piano = group(p, 1, 0, -3);
    box(piano, "#79404a", 0, 0.83, 0, 2.55, 1.66, 1.04, 0.09);
    box(piano, wood, 0, 1.72, 0, 2.68, 0.14, 1.17, 0.05);
    box(piano, "#522a39", 0, 0.86, 0.61, 2.55, 0.22, 0.55);
    for (let i = 0; i < 15; i++) {
      box(piano, cream, (i - 7) * 0.153, 1, 0.68, 0.145, 0.09, 0.47, 0.012);
      if (i % 7 !== 2 && i % 7 !== 6)
        box(piano, dark, (i - 6.5) * 0.153, 1.08, 0.54, 0.096, 0.089, 0.27);
    }
    for (const d of [-1, 1])
      box(piano, gold, d * 0.65, 1.4, 0.53, 0.91, 0.04, 0.07);
    daisy(piano, 0, 1.4, 0.55, gold, 0.14);
    bake(piano);
    add(a, piano, "piano", "🎹 تدريب الإيقاع", 1, -3, 2.62, 1.8);
  } else displays(a, place);
  for (const [id, [x, z, rot]] of Object.entries(items)) {
    const [name, w, d] = movable[id],
      g = group(p, x, 0, z);
    g.rotation.y = (rot * PI) / 2;
    ao(g, 0, 0, w * 0.898, d * 0.899, 0.041);
    if (id === "rug") {
      rod(g, teal, 0, 0.029, 0, 0.9, 0.032);
      for (const r of [0.65, 0.69, 0.83]) ring(g, cream, 0, 0.046, 0, r, 0.014);
      daisy(g, 0, 0.052, 0, cream, 0.47).rotation.x = -PI / 2;
    } else if (id === "bed") {
      legs(g, 0.844, 1.377, 0.46);
      box(g, wood, 0, 0.373, 0, 2, 0.222, 3.14, 0.062);
      box(g, cream, 0, 0.595, 0, 1.94, 0.353, 3, 0.133);
      box(g, oak, 0, 0.907, -1.459, 2, 1.076, 0.158, 0.078);
      for (const s of [-1, 1]) {
        rod(g, pine, s * 0.916, 0.865, -1.452, 0.073, 1.421);
        ball(g, gold, s * 0.916, 1.606, -1.452, 0.113);
        box(g, "#fff9da", s * 0.437, 0.883, -0.951, 0.851, 0.279, 0.65, 0.136);
      }
      box(g, fabric, 0, 0.768, 0.45, 1.99, 0.341, 2.143, 0.132);
      box(g, cream, 0, 0.919, -0.463, 1.983, 0.176, 0.37, 0.086);
      for (let j = -1; j < 2; j++)
        for (let s = -1; s <= 1; s++)
          daisy(
            g,
            j * 0.58,
            0.945,
            0.556 + s * 0.514,
            cream,
            0.144,
          ).rotation.x = -PI / 2;
    } else if (id === "night") {
      cabinet(g, 0, 0.462, 0, 0.904, 0.808, 0.817, cream);
      box(g, oak, 0, 0.882, 0, 0.98, 0.104, 0.913, 0.032);
      rod(g, wood, 0, 1.186, 0, 0.049, 0.52);
      rod(g, gold, 0, 0.968, 0, 0.159, 0.07);
      rod(g, "#ffbe55", 0, 1.534, 0, 0.205, 0.447, 0.347);
      ring(g, cream, 0, 1.32, 0, 0.346, 0.027);
    } else if (id === "closet") {
      box(g, wood, 0, 1.246, -0.12, 1.721, 2.464, 0.64, 0.04);
      box(g, pine, 0, 2.501, 0, 1.845, 0.177, 0.971, 0.051);
      for (const d of [-1, 1]) {
        const door = group(g, d * 0.84, 1.246, 0.43);
        door.name = "closet" + d;
        box(door, oak, -d * 0.418, 0, 0, 0.826, 2.39, 0.094, 0.04);
        box(door, "#df9a61", -d * 0.418, 0, 0.054, 0.69, 2.19, 0.048, 0.04);
        ball(door, gold, -d * 0.74, 0, 0.119, 0.057);
        daisy(door, -d * 0.412, 0.66, 0.097, cream, 0.14);
        bake(door);
      }
    } else if (id === "table") {
      rod(g, wood, 0, 0.507, 0, 0.15, 0.958, 0.209);
      rod(g, pine, 0, 0.131, 0, 0.478, 0.18, 0.539);
      rod(g, oak, 0, 0.971, 0, 0.864, 0.14, 0.854, 32);
      rod(g, cream, 0, 1.044, 0, 0.564, 0.029, 0.558, 32);
      pot(g, 0, 1.056, 0, 0.755, mint);
    } else if (id.startsWith("seat")) {
      legs(g, 0.286, 0.257, 0.54);
      box(g, wood, 0, 0.509, 0, 0.739, 0.12, 0.753, 0.043);
      box(g, fabric, 0, 0.597, 0, 0.702, 0.114, 0.7, 0.055);
      for (const s of [-1, 1])
        rod(g, wood, s * 0.293, 0.904, -0.317, 0.044, 0.857);
      box(g, oak, 0, 1.234, -0.318, 0.729, 0.278, 0.1, 0.046);
    } else if (id === "sofa") {
      legs(g, 0.964, 0.43, 0.324);
      box(g, mint, 0, 0.385, 0, 2.293, 0.422, 1.134, 0.117);
      box(g, mint, 0, 0.863, -0.395, 2.279, 1.038, 0.367, 0.157);
      for (const s of [-1, 1]) {
        box(g, mint, s * 1.032, 0.718, 0, 0.296, 0.563, 1.113, 0.143);
        box(g, "#92d4b3", s * 0.432, 0.626, 0.126, 0.859, 0.246, 0.861, 0.111);
        cushion(g, s * 0.573, 0.992, -0.017, fabric).rotation.z = -s * 0.28;
      }
    } else if (id === "clock") {
      box(g, wood, 0, 1, 0, 0.66, 2, 0.55, 0.061);
      box(g, dark, 0, 0.736, 0.273, 0.486, 1.11, 0.078, 0.03);
      for (const y of [0.119, 1.335, 2.054])
        box(g, oak, 0, y, 0, 0.706, 0.096, 0.597, 0.033);
      arch(g, oak, 0, 1.907, -0.254, 0.654, 0.461, 0.51);
      ball(g, gold, 0, 2.423, 0, 0.078);
      rod(g, cream, 0, 1.699, 0.296, 0.267, 0.055, 0.267, 28).rotation.x =
        PI / 2;
      ring(g, gold, 0, 1.699, 0.334, 0.262, 0.025, false);
      line(g, dark, [0, 1.7, 0.343], [0.13, 1.79, 0.343], 0.019);
      line(g, dark, [0, 1.7, 0.343], [-0.138, 1.832, 0.343], 0.015);
      const swing = group(g, 0, 1.282, 0.328);
      swing.name = "pendulum";
      rod(swing, gold, 0, -0.354, 0, 0.018, 0.72);
      ball(swing, gold, 0, -0.76, 0, 0.139, 0.139, 0.041);
      bake(swing);
      a.tick = (t) => (swing.rotation.z = 0.157 * Math.sin(t * 3.36));
    } else if (id === "fern") pot(g, 0, 0, 0, 1.672, teal);
    else {
      box(g, wood, 0, 1, 0, 1.452, 2, 0.568, 0.026);
      for (let j = 0; j < 3; j++) {
        box(g, dark, 0, 0.406 + j * 0.612, 0.25, 1.296, 0.552, 0.123);
        for (let k = 0; k < 7; k++)
          box(
            g,
            pick([pink, teal, cream, gold]),
            k * 0.17 - 0.513,
            0.36 + j * 0.612,
            0.328,
            0.149,
            randHeight(k),
            0.14,
            0.013,
          );
      }
    }
    const mesh = bake(g),
      tint = paints[place + id];
    if (mesh && tint) {
      const attr = mesh.geometry.getAttribute("color"),
        rgb = [
          [1, 1, 1],
          [1, 0.32, 0.53],
          [0.18, 0.86, 0.84],
          [0.58, 0.39, 1],
        ][tint];
      for (let i = 0; i < attr.count; i++) {
        const v = Math.max(attr.getX(i), attr.getY(i), attr.getZ(i));
        attr.setXYZ(i, v * rgb[0], v * rgb[1], v * rgb[2]);
      }
    }
    add(
      a,
      g,
      id,
      name,
      x,
      z,
      id === "rug" ? 0 : rot % 2 ? d : w,
      id === "rug" ? 0 : rot % 2 ? w : d,
    );
  }
  if(big){
    walls[0].userData.lights=festiveLights(walls[0]);
    const flicker=hearth(walls[3]),tick=a.tick;
    a.tick=t=>{tick(t);flicker(t)}
  }
  return { a, walls };
}
function randHeight(k: number) {
  return 0.39 + 0.053 * Math.cos(k * 4);
}
