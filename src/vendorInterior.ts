import { area, add, Area } from "./world";
import { dispose } from "./plots";
import {
  Obj,
  group,
  ball,
  rod,
  tube,
  ring,
  line,
  arch,
  box,
  lathe,
  cream,
  wood,
  gold,
  dark,
  pink,
  teal,
  ao,
  bake,
  daisy,
  pot,
  tau,
  PI,
} from "./art";

const ink = "#42232c",
  berry = "#c4365b",
  vanilla = "#fff8e1",
  honey = "#ffbe57";
const accents = ["#349e8d", "#6484c3", "#bd657a"],
  glazes = ["#ef8394", "#aa83c5", "#e07a45"];
const names = ["لوز", "بندق", "مشمش", "ليلى", "نور", "ورد", "توت", "فستق"];
export function guestName(i: number) {
  return names[i % names.length];
}

export function cup(
  p: Obj,
  x: number,
  y: number,
  z: number,
  c: string,
  scale = 1,
) {
  const g = group(p, x, y, z);
  g.scale.setScalar(scale);
  rod(g, cream, 0, 0.022, 0, 0.235, 0.035, 0.213, 20);
  lathe(
    g,
    c,
    0,
    0,
    0,
    [
      [0, 0.045],
      [0.092, 0.045],
      [0.137, 0.1],
      [0.159, 0.238],
      [0.15, 0.249],
      [0.133, 0.246],
      [0.11, 0.124],
    ],
    16,
  );
  rod(g, "#7a4432", 0, 0.221, 0, 0.137, 0.014, 0.13, 18);
  ring(g, c, 0.172, 0.144, 0, 0.069, 0.019, false);
  ring(g, cream, 0, 0.232, 0, 0.065, 0.01);
}
export function cake(
  p: Obj,
  x: number,
  y: number,
  z: number,
  tint: string,
  scale = 1,
) {
  const g = group(p, x, y, z);
  g.scale.setScalar(scale);
  rod(g, gold, 0, 0.026, 0, 0.364, 0.054, 0.337, 22);
  rod(g, tint, 0, 0.188, 0, 0.31, 0.281, 0.31, 22);
  rod(g, vanilla, 0, 0.184, 0, 0.313, 0.042, 0.313, 22);
  rod(g, vanilla, 0, 0.328, 0, 0.309, 0.055, 0.321, 22);
  for (let i = 0; i < 9; i++) {
    const t = (i * tau) / 9,
      dx = 0.244 * Math.cos(t),
      dz = 0.244 * Math.sin(t);
    ball(g, vanilla, dx, 0.357, dz, 0.086, 0.063, 0.081, true);
    if (i % 2) ball(g, berry, dx, 0.438, dz, 0.069, 0.087, 0.069, true);
  }
  ball(g, berry, 0, 0.43, 0, 0.113, 0.138, 0.111);
  ball(g, "#73b64a", -0.06, 0.57, 0, 0.093, 0.04, 0.05, true).rotation.z = -0.4;
}
function archWindow(p: Obj, x: number, c: string) {
  const g = group(p, x, 1, 0.095);
  arch(g, wood, 0, 0, 0, 1.75, 2.32, 0.046);
  arch(g, cream, 0, 0.063, 0.058, 1.636, 2.196, 0.028);
  arch(g, "#ace4ed", 0, 0.133, 0.103, 1.47, 2.032, 0.029);
  for (const side of [-1, 1]) {
    ball(
      g,
      "#9acb56",
      side * 0.35,
      0.39,
      0.136,
      0.374,
      side === 1 ? 0.27 : 0.135,
      0.021,
    );
    ball(g, cream, side * 0.414, 1.406, 0.132, 0.188, 0.102, 0.021);
  }
  box(g, cream, 0, 1.122, 0.156, 0.066, 2.11, 0.052);
  box(g, cream, 0, 1.29, 0.156, 1.54, 0.067, 0.053);
  box(g, wood, 0, 0.114, 0.183, 1.896, 0.142, 0.375, 0.035);
  for (const i of [-1, 0, 1]) {
    rod(g, c, i * 0.406, 0.32, 0.248, 0.143, 0.226, 0.092);
    daisy(g, i * 0.406, 0.551, 0.275, i === 0 ? pink : vanilla, 0.151);
  }
}
function shell(a: Area, sweet: boolean, c: string) {
  const ground = group(a.root);
  box(ground, "#a2c95f", 0, -0.617, 0, 48, 0.084, 48);
  box(ground, wood, 0, -0.313, 0, 11.37, 0.44, 8.18, 0.067);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 12; j++) {
      const shade = sweet
        ? (i + j) % 2
          ? "#ffe5c4"
          : "#ffc5b6"
        : (i + j) % 2
          ? "#e8a970"
          : "#f1b677";
      box(
        ground,
        shade,
        (i - 7.5) * 0.7,
        -0.063,
        ((j - 5.5) * 2) / 3,
        0.692,
        0.126,
        0.66,
      );
    }
  for (let k = 0; k < 36; k++) {
    const x = 7.51 * Math.cos((k * tau) / 36),
      z = 6.16 * Math.sin((k * tau) / 36);
    ball(
      ground,
      k % 2 ? "#81b448" : "#71aa39",
      x,
      -0.48,
      z,
      1,
      1.14,
      0.83,
      true,
    );
    daisy(ground, x, 0.6, z, k % 3 ? cream : pink, 0.21);
  }
  bake(ground, false);
  const walls = [0, 1, 2, 3].map((i) => {
    const w = i % 2 ? 8.05 : 11.27;
    const g = group(a.root, [0, 5.6, 0, -5.6][i], 0, [-4, 0, 4, 0][i]);
    g.rotation.y = (-i * PI) / 2;
    box(g, sweet ? "#ffdfd1" : "#ffdfab", 0, 1.81, 0, w, 3.62, 0.161);
    box(g, c, 0, 0.535, 0.085, w, 1.07, 0.114);
    for (const h of [0.137, 1.04, 3.59])
      box(g, cream, 0, h, 0.139, w, 0.126, 0.126, 0.025);
    for (let k = -Math.floor(w / 0.892); k <= Math.floor(w / 0.892); k++)
      box(g, cream, k * 0.435, 0.551, 0.146, 0.029, 0.818, 0.026);
    if (i === 2) {
      const door = group(g);
      door.name = "front-door";
      arch(door, wood, 0, 0, 0.173, 1.98, 2.783, 0.064);
      arch(door, c, 0, 0, 0.263, 1.784, 2.635, 0.063);
      arch(door, "#a4e6ed", 0, 1.11, 0.352, 1.359, 1.337, 0.044);
      box(door, cream, 0, 1.75, 0.425, 0.05, 1.31, 0.057);
      ball(door, gold, 0.711, 0.89, 0.412, 0.107);
      bake(door, false);
    }
    for (const side of [-1, 1])
      archWindow(g, side * (i % 2 ? 1.921 : 4.116), c);
    if (!i) {
      // Awning, scallops, pendant lights and a dimensional sign
      for (let k = -7; k <= 7; k++) {
        const color = k % 2 ? c : vanilla;
        box(g, color, k * 0.387, 3.45, 0.573, 0.39, 0.102, 1.218).rotation.x =
          0.307;
        ball(g, color, k * 0.387, 3.257, 1.097, 0.199, 0.204, 0.089, true);
      }
      for (const side of [-1, 1]) {
        const lamp = group(g, side * 2.06, 0, 1.022);
        rod(lamp, dark, 0, 2.984, 0, 0.018, 0.699);
        ball(lamp, "#ffe785", 0, 2.548, 0, 0.163, 0.184, 0.157);
        rod(lamp, wood, 0, 2.703, 0, 0.087, 0.239, 0.317, 16);
        ring(lamp, gold, 0, 2.585, 0, 0.314, 0.023);
      }
      box(g, wood, 0, 2.349, 0.218, 2.147, 1.342, 0.166, 0.069);
      box(
        g,
        sweet ? "#8e3d5c" : "#244b46",
        0,
        2.353,
        0.315,
        1.975,
        1.168,
        0.056,
        0.017,
      );
      for (const side of [-1, 1])
        for (const h of [2.119, 2.34, 2.555])
          box(g, cream, side * 0.714, h, 0.352, 0.265, 0.034, 0.02);
      if (sweet) cake(g, 0, 1.931, 0.375, pink, 1.34);
      else {
        cup(g, -0.038, 2.002, 0.382, vanilla, 1.796);
        for (const x of [-0.15, 0, 0.15])
          tube(
            g,
            cream,
            0.017,
            [x, 2.468, 0.444],
            [x - 0.04, 2.599, 0.444],
            [x + 0.042, 2.746, 0.444],
          );
      }
    }
    bake(g, false);
    return g;
  });
  const exit = group(a.root, 0, 0, 3.598);
  box(exit, c, 0, 0.029, 0, 1.965, 0.055, 0.732, 0.027);
  for (const d of [-1, 1])
    line(exit, cream, [0, 0.073, 0.191], [d * 0.344, 0.073, -0.178], 0.049);
  bake(exit);
  add(a, exit, "exit", "العودة إلى الحديقة", 0, 3.67, 0, 0, 1.14);
  return walls;
}
function espresso(p: Obj, x: number, c: string, level: number) {
  const g = group(p, x, 1.106, 0);
  const finish = [c, "#c94444", "#306079"][level];
  box(g, finish, 0, 0.551, -0.109, 1.361, 1.138, 0.674, 0.089);
  box(g, dark, 0, 0.479, 0.276, 1.146, 0.701, 0.136, 0.058);
  box(g, finish, 0, 1.004, 0.241, 1.408, 0.407, 0.502, 0.098);
  box(g, cream, 0, 0.081, 0.297, 1.369, 0.146, 0.651, 0.066);
  for (let i = -5; i <= 5; i++)
    box(g, dark, 0.103 * i, 0.152, 0.455, 0.031, 0.021, 0.211);
  for (let i = -1; i < 2; i++) {
    const radius = i ? 0.079 : 0.142;
    ring(g, gold, i * 0.436, 1.008, 0.492, radius, 0.019, false);
    ball(
      g,
      i ? cream : vanilla,
      i * 0.436,
      1.008,
      0.494,
      radius,
      radius,
      0.041,
    );
  }
  line(g, ink, [0, 1.008, 0.537], [0.062, 1.085, 0.537], 0.013);
  for (const d of [-1, 1]) {
    rod(g, gold, d * 0.261, 0.769, 0.411, 0.136, 0.106, 0.099);
    rod(g, dark, d * 0.261, 0.693, 0.422, 0.028, 0.134);
    cup(g, d * 0.262, 0.158, 0.431, d === 1 ? vanilla : c);
  }
  if (level > 0)
    for (const d of [-1, 1]) {
      rod(g, dark, d * 0.415, 1.303, -0.065, 0.183, 0.306, 0.126);
      rod(g, gold, d * 0.415, 1.48, -0.065, 0.21, 0.073);
    }
  if (level === 2)
    tube(
      g,
      gold,
      0.042,
      [0.631, 0.94, 0.393],
      [0.798, 0.735, 0.43],
      [0.796, 0.284, 0.595],
    );
}
function oven(p: Obj) {
  const g = group(p, -0.644, 1.117, 0);
  box(g, pink, 0, 0.647, 0, 1.708, 1.315, 0.993, 0.161);
  box(g, vanilla, 0, 0.543, 0.491, 1.448, 0.886, 0.136, 0.091);
  box(g, "#723742", 0, 0.493, 0.566, 1.248, 0.599, 0.038, 0.019);
  box(g, gold, 0, 0.91, 0.638, 1.156, 0.076, 0.082, 0.036);
  for (const d of [-1, 1])
    ball(g, gold, d * 0.493, 1.124, 0.489, 0.114, 0.114, 0.078);
  box(g, wood, 0, 1.124, 0.489, 0.459, 0.158, 0.066, 0.027);
  for (const k of [-1, 0, 1]) {
    rod(g, "#b75841", k * 0.364, 0.352, 0.595, 0.127, 0.177, 0.079);
    ball(g, honey, k * 0.364, 0.441, 0.598, 0.151, 0.092, 0.118);
  }
}
function counters(a: Area, sweet: boolean, c: string, level: number) {
  if (!sweet)
    add(
      a,
      group(a.root, 1.74, 0, -3),
      "barista",
      "تحضير القهوة",
      1.74,
      -3,
      0,
      0,
      1.08,
    );
  for (const sign of [-1, 1]) {
    const x = sign * 1.769,
      z = sweet ? -2.613 : -1.42,
      machine = sign === 1;
    const g = group(a.root, x, 0, z);
    box(g, wood, 0, 0.539, 0, 3.5, 1.013, 1.521, 0.051);
    box(g, c, 0, 0.546, 0.745, 3.47, 0.853, 0.088);
    for (let k = -5; k <= 5; k++)
      box(g, cream, k * 0.307, 0.547, 0.797, 0.039, 0.756, 0.033);
    box(g, honey, 0, 0.943, 0.768, 3.455, 0.047, 0.076);
    box(g, cream, 0, 1.043, 0, 3.539, 0.153, 1.675, 0.051);
    ao(g, 0, 0, 2.54, 1.33, 0.012);
    const badge = group(g, 0, 0.541, 0.816);
    ball(badge, wood, 0, 0, 0, 0.488, 0.381, 0.061);
    ball(badge, cream, 0, 0, 0.055, 0.43, 0.324, 0.046);
    daisy(badge, 0, 0, 0.125, sweet ? pink : c, 0.254).rotation.x = 0;
    if (machine) {
      if (sweet) oven(g);
      else espresso(g, -0.556, c, level);
      for (const d of [0, 1, 2]) {
        const x = 0.577 + d * 0.404,
          h = 0.457 + d * 0.109;
        rod(g, [gold, pink, teal][d], x, 1.121 + h / 2, 0, 0.156, h, 0.172);
        rod(g, wood, x, 1.161 + h, 0, 0.171, 0.064);
        box(g, cream, x, 1.35, 0.156, 0.141, 0.121, 0.021);
      }
    } else {
      // Antique till and display stands
      const till = group(g, 0.942, 1.135, 0.227);
      box(till, wood, 0, 0.11, 0, 0.733, 0.219, 0.664, 0.061);
      box(till, c, 0, 0.351, -0.09, 0.635, 0.46, 0.319, 0.049);
      box(till, dark, 0, 0.433, 0.077, 0.519, 0.177, 0.029, 0.013);
      for (let d = -2; d <= 2; d++) {
        rod(till, gold, d * 0.109, 0.246, 0.211, 0.039, 0.063);
        box(till, cream, d * 0.063, 0.437, 0.093, 0.022, 0.083, 0.018);
      }
      pot(g, -1.336, 1.113, 0.037, 1.18, c);
      for (const k of [-1, 1]) {
        const x = k * 0.387 - 0.21,
          h = k === -1 ? 0.415 : 0.175;
        rod(g, wood, x, 1.12 + h / 2, 0, 0.079, h, 0.151);
        rod(g, gold, x, 1.12 + h, 0, 0.402, 0.05, 0.368, 20);
        if (sweet) cake(g, x, 1.145 + h, 0, k === -1 ? pink : dark);
        else cup(g, x, 1.145 + h, 0, k === -1 ? c : vanilla, 1.451);
      }
    }
    bake(g);
    add(
      a,
      g,
      machine ? "machine" : "manage",
      machine
        ? sweet
          ? "فرن الحلويات"
          : "آلة القهوة"
        : sweet
          ? "إدارة المتجر"
          : "إدارة المقهى",
      x,
      z,
      3.518,
      1.657,
    );
  }
}
function seating(a: Area, c: string, sweet: boolean) {
  for (const side of [-1, 1]) {
    const x = side * 3.718,
      z = 1.365;
    const table = group(a.root, x, 0, z);
    ao(table, 0, 0, 1.437, 1.622, 0.014);
    rod(table, wood, 0, 0.407, 0, 0.122, 0.811, 0.269);
    rod(table, wood, 0, 0.844, 0, 0.825, 0.149, 0.82, 24);
    rod(table, cream, 0, 0.935, 0, 0.816, 0.067, 0.82, 24);
    ring(table, honey, 0, 0.974, 0, 0.74, 0.021);
    pot(table, 0.229, 0.969, -0.068, 0.814, c);
    for (const d of [-1, 1]) {
      const seat = group(table, d * 1.037, 0, 0);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          rod(seat, wood, sx * 0.168, 0.25, sz * 0.168, 0.041, 0.492);
      rod(seat, c, 0, 0.494, 0, 0.357, 0.154, 0.351, 18);
      box(seat, c, d * 0.274, 0.817, 0, 0.132, 0.69, 0.65, 0.066);
      daisy(seat, 0, 0.579, 0, cream, 0.186).rotation.x = -PI / 2;
    }
    bake(table);
    add(a, table, "table" + (side + 1), "قائمة الطلبات", x, z, 2.805, 1.658);
  }
}
export function visitor(a: Area, index: number, sweet: boolean, slot: number) {
  const person = index % names.length,
    i = person % 3,
    fur = [
      "#fff2d8",
      "#be7749",
      "#ffae56",
      "#e5bbb9",
      "#b2a0ad",
      "#f9d4a4",
      "#e5e0f0",
      "#ca9978",
    ][person],
    suit = [
      "#bb78bf",
      "#3da7ae",
      "#df5b63",
      "#678bcc",
      "#ee795e",
      "#4d8177",
      "#e9ae42",
      "#97bd58",
    ][person];
  const side = slot ? 1 : -1;
  const base = group(a.root, 0, 0, 3.88),
    feet: import("three").Group[] = [];
  const tray = group(a.root, side * 3.24, 0.97, 1.365);
  if (sweet) cake(tray, 0, 0, 0, pink, 0.9);
  else cup(tray, 0, 0, 0, teal);
  bake(tray);
  tray.visible = false;
  const menu = group(base, side * 0.42, 1.23, 0);
  for (const d of [-1, 1]) {
    box(menu, teal, 0.03, 0, d * 0.116, 0.038, 0.336, 0.241, 0.014).rotation.y =
      d * 0.22;
    for (let j = 0; j < 3; j++)
      box(
        menu,
        cream,
        0.031 + side * 0.041,
        0.08 - j * 0.07,
        d * 0.116,
        0.014,
        0.021,
        0.143,
      );
  }
  bake(menu);
  menu.visible = false;
  ao(base, 0, 0, 0.66, 0.542, 0.014);
  const body = group(base);
  body.rotation.y = 0.486;
  const head = group(body, 0, 1.123, 0),
    eyes = group(head);
  const arm = group(body, -0.285, 0.655, 0);
  ball(head, fur, 0, 0, 0, 0.479, 0.41, 0.393);
  ball(head, vanilla, 0, -0.116, 0.361, 0.169, 0.113, 0.06);
  ball(head, ink, 0, -0.073, 0.413, 0.046, 0.033, 0.022);
  for (const d of [-1, 1]) {
    if (!i) {
      ball(
        head,
        fur,
        d * 0.216,
        0.517,
        -0.038,
        0.132,
        0.338,
        0.104,
      ).rotation.z = -d * 0.194;
      ball(
        head,
        "#ffafab",
        d * 0.219,
        0.535,
        0.044,
        0.07,
        0.249,
        0.035,
      ).rotation.z = -d * 0.194;
    } else if (i === 1) {
      ball(head, fur, d * 0.341, 0.301, 0, 0.174, 0.168, 0.13);
      ball(head, "#964432", d * 0.341, 0.301, 0.079, 0.116, 0.117, 0.067);
    } else {
      rod(head, fur, d * 0.29, 0.368, -0.06, 0.009, 0.363, 0.19, 6).rotation.z =
        -d * 0.432;
      ball(head, pink, d * 0.31, 0.384, 0.006, 0.054, 0.091, 0.038).rotation.z =
        -d * 0.432;
    }
    ball(eyes, ink, d * 0.18, 0.021, 0.367, 0.044, 0.064, 0.031);
    ball(eyes, vanilla, d * 0.167, 0.039, 0.396, 0.015);
    ball(
      head,
      "#ff8f89",
      d * 0.275,
      -0.074,
      0.312,
      0.064,
      0.033,
      0.018,
    ).rotation.y = 0.495 * d;
    tube(
      head,
      ink,
      0.009,
      [0, -0.094, 0.418],
      [d * 0.031, -0.144, 0.424],
      [d * 0.071, -0.122, 0.419],
    );
    const foot = group(body, d * 0.151, 0.29, 0);
    feet.push(foot);
    ball(foot, fur, 0, -0.134, 0, 0.112, 0.17, 0.146);
    ball(foot, suit, 0, -0.188, 0.069, 0.122, 0.092, 0.156);
    bake(foot);
  }
  ball(body, suit, 0, 0.506, 0, 0.293, 0.326, 0.251);
  ball(arm, fur, 0, -0.152, 0, 0.094, 0.221, 0.092);
  ball(body, fur, 0.316, 0.501, 0, 0.094, 0.221, 0.092).rotation.z = 0.23;
  ring(body, vanilla, 0, 0.717, 0, 0.242, 0.039);
  daisy(body, 0, 0.491, 0.258, vanilla, 0.129).rotation.x = 0;
  daisy(head, 0.299, 0.239, 0.237, suit, 0.136).rotation.x = 0;
  const icon = group(base, -side * 0.48, 2.127, 0);
  ball(icon, cream, 0, 0, 0, 0.36, 0.317, 0.134);
  ball(icon, cream, 0.127, -0.329, 0, 0.079);
  if (sweet) cake(icon, 0, -0.167, 0.126, pink, 0.51);
  else cup(icon, 0, -0.156, 0.143, teal, 1.105);
  bake(eyes);
  bake(head);
  bake(arm);
  bake(body);
  bake(icon, false);
  const id = slot ? "guest2" : "guest",
    name = "طلب " + guestName(index);
  let guest = a.things.find((o) => o.id === id);
  if (guest) {
    dispose(guest.node);
    guest.node = base;
    guest.name = name;
  } else {
    add(a, base, id, name, side * 3.72, 1.365, 0, 0, 1);
    guest = a.things.at(-1)!;
  }
  // A seated visitor shares the table's interaction footprint, never its collision geometry.
  guest.w = 2.805;
  guest.d = 1.658;
  const heart = group(base, 0, 2.36, 0);
  for (const d of [-1, 1])
    ball(heart, pink, d * 0.079, 0, 0, 0.112, 0.177, 0.096).rotation.z =
      -d * 0.64;
  bake(heart, false);
  return {
    base,
    tray,
    stroll(t:number,angle:number){
 tray.visible=menu.visible=heart.visible=icon.visible=false;
 body.rotation.y=angle;
 const step=Math.sin(t*7);
 feet.forEach((foot,i)=>foot.rotation.x=(i?1:-1)*step*.5);
 body.position.y=.046*Math.abs(step);arm.rotation.x=step*.45;head.rotation.y=.22*Math.sin(t*2);
 },
 animate(t: number, elapsed: number, paid: number) {
      const leaving = paid >= 0,
        walk = leaving
          ? Math.max(0, 3.8 - paid)
          : Math.min(2.6, Math.max(0, elapsed));
      const path = [
        [0, 3.95],
        [side * 0.85, 2.88],
        [side * 2.55, 2.8],
        [side * 2.68, 1.365],
      ];
      const progress = Math.min(2.999, (walk / 2.6) * 3),
        j = Math.floor(progress),
        f = progress - j;
      const [x, z] = path[j],
        [nx, nz] = path[j + 1];
      base.visible = elapsed >= 0 && (!leaving || paid < 3.8);
      base.position.set(x + (nx - x) * f, 0, z + (nz - z) * f);
      const seated = Math.max(
        0,
        Math.min(1, leaving ? (1.56 - paid) * 3 : (elapsed - 2.6) * 3),
      );
      const heading = Math.atan2(nx - x, nz - z) + (leaving ? Math.PI : 0);
      body.rotation.y =
        heading +
        Math.atan2(
          Math.sin(side * 1.57 - heading),
          Math.cos(side * 1.57 - heading),
        ) *
          seated;
      const gait = Math.sin(walk * 10) * (1 - seated);
      feet.forEach(
        (foot, i) =>
          (foot.rotation.x = (i ? 1 : -1) * gait * 0.72 - seated * 1.28),
      );
      body.position.y =
        0.325 * seated + 0.046 * Math.abs(gait) + 0.018 * Math.sin(t * 3);
      head.rotation.y =
        -side *
        seated *
        (menu.visible ? 0.04 : 0.68 + 0.24 * Math.sin(t * 1.7 + index));
      head.rotation.z = 0.086 * Math.sin(t * 2);
      head.rotation.x = menu.visible
        ? 0.41
        : heart.visible
          ? 0.24 * Math.sin(t * 12)
          : 0;
      arm.rotation.z =
        -0.24 -
        (heart.visible ? 2.1 : icon.visible ? 1.07 : 0) *
          (0.78 + 0.21 * Math.sin(t * 5));
      arm.rotation.x = gait * 0.52;
      eyes.scale.y = Math.max(
        0.06,
        1 - Math.pow(Math.max(0, Math.cos(t * 1.873 + index)), 240),
      );
      icon.position.y = 2.42 + 0.046 * Math.sin(t * 3);
      icon.visible = !leaving && elapsed >= 4;
      menu.visible = !leaving && elapsed >= 2.94 && elapsed < 4;
      heart.visible = tray.visible = leaving && paid < 1.59;
      base.userData.phase = leaving
        ? paid < 1.6
          ? "happy"
          : "leaving"
        : elapsed < 2.94
          ? "walking"
          : elapsed < 4
            ? "reading"
            : "waiting";
    },
  };
}
export function interior(
  sweet: boolean,
  theme: number,
  equipment: number,
  serial: (slot: number) => number,
) {
  const a = area(),
    c = (sweet ? glazes : accents)[theme] ?? teal;
  const walls = shell(a, sweet, c);
  counters(a, sweet, c, equipment);
  seating(a, c, sweet);
  const seats = [0, 1].map((slot) => {
    let index = serial(slot),
      guest = visitor(a, index, sweet, slot),
      start = -1,
      paid = -1;
    return (t: number) => {
      if (start < 0) start = t + slot * 1.55;
      if (serial(slot) !== index && paid < 0) paid = t;
      if (paid >= 0 && t - paid > 4.35) {
        dispose(guest.tray);
        index = serial(slot);
        guest = visitor(a, index, sweet, slot);
        start = t;
        paid = -1;
      }
      guest.animate(t, t - start, paid < 0 ? -1 : t - paid);
    };
  });
  a.tick = (t) => seats.forEach((fn) => fn(t));
  return { a, walls };
}
