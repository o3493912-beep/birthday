import * as T from "three";
import {
  Obj,
  group,
  ball,
  box,
  rod,
  arch,
  bake,
  tube,
  PI,
  cream,
  gold,
  pink,
  wood,
  dark,
  leaf,
  teal,
  ring,
  line,
  pick,
  rand,
  ao,
  pot,
  mesh,
} from "./art";
import { bloom as daisy, shingle } from "./gardenArt";
const trim = "#fff4cf",
  wall = "#ffe19f",
  oak = "#ae5d39";
export function windowBox(
  p: Obj,
  x: number,
  y: number,
  z: number,
  inside = false,
) {
  const g = group(p, x, y, z);
  box(g, oak, 0, 0, 0, 1.59, 1.64, 0.1, 0.055);
  box(g, trim, 0, 0, 0.05, 1.48, 1.53, 0.108, 0.04);
  box(g, inside ? "#a3e9fa" : "#6095a2", 0, 0, 0.11, 1.29, 1.36, 0.03);
  for (const s of [-1, 1]) {
    const shutter = group(g, s * 0.972, 0, 0.1);
    shutter.rotation.y = -s * 0.24;
    if (!inside) {
      for (let i = -1; i <= 1; i++)
        box(shutter, teal, 0.14 * i, 0, 0, 0.138, 1.51, 0.077, 0.02);
      for (const h of [-0.52, 0.52])
        box(shutter, "#268782", 0, h, 0.041, 0.45, 0.105, 0.052, 0.016);
    }
    for (let j = 0; j < 4; j++) {
      const curtain = ball(
        g,
        inside ? "#ef8881" : "#ffe8b2",
        s * (0.43 + j * 0.085),
        0.014,
        0.139,
        0.115,
        0.764,
        0.054,
      );
      curtain.rotation.z = -s * 0.156;
    }
  }
  box(g, trim, 0, 0, 0.19, 0.073, 1.49, 0.064);
  box(g, trim, 0, 0, 0.19, 1.44, 0.073, 0.064);
  box(g, trim, 0, -0.834, 0.101, 1.91, 0.13, 0.406, 0.033);
  if (inside) return;
  box(g, wood, 0, -0.849, 0.372, 1.72, 0.344, 0.418, 0.05);
  box(g, "#d67a49", 0, -0.717, 0.378, 1.81, 0.094, 0.45, 0.022);
  for (let i = 0; i < 17; i++) {
    const x = rand(-0.82, 0.82);
    ball(
      g,
      pick([leaf, "#90bd37", "#467c31"]),
      x,
      -0.63,
      0.425,
      0.155,
      rand(0.12, 0.26),
      0.165,
      true,
    ).rotation.z = rand(-1, 1);
    daisy(
      g,
      x,
      rand(-0.69, -0.38),
      rand(0.48, 0.62),
      pick([pink, "#fff1ce", "#ff3447", "#ffae32"]),
      rand(0.084, 0.15),
    );
  }
}
function roof(
  p: Obj,
  width: number,
  depth: number,
  height: number,
  rows: number,
) {
  const a = Math.atan2(height, depth),
    len = Math.hypot(height, depth);
  for (const s of [-1, 1]) {
    const g = group(p, 0, height, 0);
    g.rotation.x = s * a;
    box(g, oak, 0, -0.104, (s * len) / 2, width, 0.22, len + 0.16, 0.052);
    for (let i = 0; i < rows; i++) {
      const l = len / rows,
        w = width / Math.round(width / 0.56),
        count = Math.round(width / w);
      for (let j = 0; j < count + (i % 2); j++) {
        const end = i % 2 && (j === 0 || j === count);
        shingle(
          g,
          pick(["#e05a41", "#e86244", "#f0774e", "#d9533f", "#ec674b"]),
          -width / 2 +
            (j + 0.5 - (i % 2) * 0.5) * w +
            (end ? (j ? -0.25 : 0.25) * w : 0),
          0.062,
          s * l * (i + 0.57),
          end ? w / 2 : w - 0.004,
          0.165,
          l + 0.161,
          s,
        );
      }
    }
    for (const side of [-1, 1]) {
      box(
        g,
        trim,
        (side * width) / 2,
        -0.027,
        (s * len) / 2,
        0.184,
        0.28,
        len + 0.43,
        0.084,
      );
      box(
        g,
        oak,
        (side * width) / 2,
        -0.202,
        (s * len) / 2,
        0.153,
        0.12,
        len + 0.41,
        0.047,
      );
    }
    box(
      g,
      trim,
      0,
      -0.134,
      s * (len + 0.113),
      width + 0.12,
      0.174,
      0.153,
      0.049,
    );
  }
  for (let x = -width / 2 + 0.18; x < width / 2; x += 0.42)
    line(
      p,
      "#fa8153",
      [x - 0.23, height + 0.107, 0],
      [x + 0.23, height + 0.107, 0],
      0.173,
    );
}
function gable(
  p: Obj,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) {
  const shape = new T.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(0, h);
  shape.lineTo(w, 0);
  shape.closePath();
  mesh(
    p,
    new T.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }),
    wall,
    x,
    y,
    z - d,
  );
  const r = group(p, x, y, z - d / 2);
  r.rotation.y = PI / 2;
  roof(r, d + 0.77, w + 0.34, h + 0.13, 6);
}
export function cottage(p: Obj) {
  const g = group(p, -1.5, 0, 0);
  box(g, wall, 0, 1.56, -2.54, 8, 3.12, 5.08, 0.07);
  for (const s of [-1, 1]) {
    const end = group(g, 4 * s, 0, -2.54);
    end.rotation.y = (s * PI) / 2;
    const shape = new T.Shape();
    shape.moveTo(-2.55, 3);
    shape.lineTo(0, 5.31);
    shape.lineTo(2.55, 3);
    mesh(end, new T.ShapeGeometry(shape), wall);
    windowBox(end, 0, 1.66, 0);
    for (const z of [0, -5.06])
      box(g, oak, 3.945 * s, 1.54, z, 0.19, 3.1, 0.22, 0.024);
  }
  for (let i = 0; i < 13; i++)
    box(
      g,
      pick(["#d1895c", "#bc7850", "#d9996c"]),
      -3.7 + i * 0.616,
      0.197,
      0.056,
      0.603,
      0.388,
      0.193,
      0.041,
    );
  box(g, oak, 0, 2.96, 0.052, 8.2, 0.18, 0.22, 0.025);
  roof(group(g, 0, 3.02, -2.54), 8.94, 3.19, 2.43, 8);
  box(g, wall, 0, 1.47, 0.29, 2.64, 2.94, 0.64, 0.035);
  gable(g, 0, 2.89, 0.645, 1.38, 1.68, 2.57);
  for (const s of [-1, 1]) {
    windowBox(g, s * 2.622, 1.71, 0.068);
    box(g, oak, s * 1.278, 1.47, 0.635, 0.154, 2.94, 0.167, 0.033);
    line(g, oak, [s * 1.26, 2.83, 0.66], [0, 4.43, 0.66], 0.079);
  }
  rod(g, "#803d2c", 0, 3.517, 0.696, 0.424, 0.12, 0.424, 32).rotation.x =
    PI / 2;
  ring(g, trim, 0, 3.517, 0.784, 0.354, 0.058, false);
  ball(g, "#7dbaba", 0, 3.517, 0.777, 0.323, 0.321, 0.027);
  box(g, cream, 0, 3.517, 0.813, 0.065, 0.65, 0.052);
  box(g, cream, 0, 3.517, 0.813, 0.65, 0.065, 0.052);
  arch(g, oak, 0, 0.108, 0.63, 1.96, 2.68, 0.11);
  arch(g, trim, 0, 0.109, 0.747, 1.73, 2.562, 0.078);
  arch(g, "#236764", 0, 0.11, 0.837, 1.55, 2.45, 0.045);
  for (let i = -4; i <= 4; i++) {
    const h = 1.66 + Math.sqrt(0.756 ** 2 - (i * 0.166) ** 2);
    box(
      g,
      i % 2 ? "#35998e" : "#40a59a",
      i * 0.166,
      0.138 + h / 2,
      0.881,
      0.162,
      h,
      0.052,
      0.02,
    );
  }
  for (let j = 0; j < 2; j++)
    box(g, "#26746c", 0, 0.418 + j * 0.8, 0.935, 1.47, 0.115, 0.055, 0.023);
  ring(g, "#427132", 0, 1.839, 0.989, 0.338, 0.079, false);
  for (let i = 0; i < 22; i++) {
    const a = (i * PI) / 11,
      x = Math.sin(a) * 0.33,
      y = 1.839 + Math.cos(a) * 0.33;
    ball(g, i % 2 ? leaf : "#8ec745", x, y, 1.01, 0.103, 0.085, 0.089, true);
    if (i % 3 === 0) daisy(g, x, y, 1.105, i % 2 ? cream : pink, 0.087);
  }
  ball(g, dark, 0.521, 1.11, 0.956, 0.11, 0.17, 0.043);
  ball(g, gold, 0.521, 1.11, 1.04, 0.094);
  box(g, "#cb9268", 0, 0.078, 1.037, 2.32, 0.156, 0.864, 0.043);
  box(g, "#f4c48d", 0, 0.043, 1.521, 2.58, 0.088, 0.347, 0.027);
  for (const s of [-1, 1]) {
    pot(g, s * 1.404, 0, 1.063, 1.48, teal);
    const l = group(g, s * 1.092, 2.18, 0.909);
    box(l, dark, 0, 0.217, -0.132, 0.083, 0.084, 0.32);
    rod(l, dark, 0, 0.146, 0, 0.046, 0.149, 0.219, 6);
    rod(l, "#ffda6f", 0, -0.078, 0, 0.174, 0.296, 0.119, 6);
    rod(l, dark, 0, -0.251, 0, 0.157, 0.068, 0.125, 6);
  }
  const ch = group(g, 2.79, 4.12, -2.03);
  box(ch, "#faca90", 0, 0.931, 0, 0.776, 1.86, 0.754, 0.044);
  for (let j = 0; j < 6; j++)
    box(
      ch,
      "#d97851",
      rand(-0.23, 0.23),
      0.65 + j * 0.195,
      0.382,
      0.26,
      0.135,
      0.041,
      0.018,
    );
  box(ch, oak, 0, 1.866, 0, 0.956, 0.203, 0.948, 0.046);
  box(ch, "#e97d52", 0, 2.054, 0, 0.876, 0.213, 0.862, 0.034);
  // Trailing rose vines over the eaves
  for (const s of [-1, 1])
    for (let i = 0; i < 66; i++) {
      const a = i / 66,
        x = s * (3.96 - a * 2.4 + rand(-0.12, 0.12)),
        y = 2.958 - Math.pow(1 - a, 8) * 2.59 + rand(-0.21, 0.11);
      ball(
        g,
        pick([leaf, "#8cbc40", "#3a893e"]),
        x,
        y,
        0.416,
        0.162,
        0.226,
        0.158,
        true,
      ).rotation.z = rand(-1, 1);
      if (i % 5 === 1)
        daisy(g, x, y, 0.572, pick(["#ff7283", "#ff4366", cream]), 0.158);
    }
  ao(g, 0, 0, 6.8, 1.79);
  bake(g);
  for(const d of [-1,1]){
    const lit=ball(g,"#ffe698",d*1.092,2.105,.909,.17,.15,.17);
      lit.material=new T.MeshBasicMaterial({color:d<0?0xff8074:0xffed9a});
      const glow=new T.PointLight(d<0?0xff3833:0xffb342,0,3.5);
    glow.position.set(d*1.092,2.105,1.25);g.add(glow);
    g.userData["lantern"+d]={lit,glow};
  }
  return g;
}
