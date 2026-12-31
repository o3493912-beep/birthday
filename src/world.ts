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
  mesh,
  texture,
  tau,
} from "./art";
import { cottage } from "./cottage";
import { bloom as daisy, grass, petal, sprig } from "./gardenArt";
export type Thing = {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  node: Obj;
  reach?: number;
};
export type Area = {
  root: T.Group;
  expanded?: boolean;
  things: Thing[];
  walls: Thing[];
  sway: Obj[];
  tick: (t: number) => void;
};
export function area(): Area {
  return {
    root: new T.Group(),
    things: [],
    walls: [],
    sway: [],
    tick: () => {},
  };
}
export function add(
  a: Area,
  node: Obj,
  id: string,
  name: string,
  x: number,
  z: number,
  w: number,
  d: number,
  reach = 1.1,
) {
  const item = { id, name, node, x, z, w, d, reach };
  if (id) a.things.push(item);
  if (w) a.walls.push(item);
  return item;
}
function tree(
  a: Area,
  x: number,
  z: number,
  size: number,
  blossom = false,
  backdrop?: Obj,
) {
  const g = group(backdrop ?? a.root, x, 0, z);
  g.scale.setScalar(size);
  const colors = blossom
    ? ["#ff92aa", "#ffa3b4", "#ffb4bd", "#ffbdc2"]
    : ["#78b635", "#94c63c", "#a0cf46", "#75b843"];
  if (!backdrop) {
    add(a, g, "", "", x, z, 0.82 * size, 0.84 * size);
    ao(g, 0, 0, 2.34, 1.68);
    tube(
      g,
      "#915032",
      0.298,
      [0, -0.2, 0],
      [0.038, 0.877, 0],
      [-0.14, 1.639, -0.031],
      [0, 2.335, 0],
    );
    for (let i = 0; i < 6; i++) {
      const b = group(g);
      b.rotation.y = i * 1.047;
      line(b, wood, [0, 1.19, 0], [0.948, 2.418, 0], 0.162, 0.085);
      line(b, wood, [0, 0.516, 0], [0.684, 0.024, 0], 0.208, 0.041);
    }
    bake(g);
  }
  const crown = group(g, 0, 1.566, 0);
  if (!backdrop) a.sway.push(crown);
  for (let i = 0; i < (backdrop ? 8 : 24); i++) {
    const angle = i * 2.4,
      dist = i === 0 ? 0 : rand(0.66, 1.365),
      h = 1.923 - dist * 0.657 + rand(-0.35, 0.21);
    const bx = Math.sin(angle) * dist,
      bz = Math.cos(angle) * dist,
      r = rand(0.738, 1.155);
    ball(crown, pick(colors), bx, h, bz, r, r * 0.899, r, true).rotation.y =
      angle;
    if (backdrop) continue;
    for (let j = 0; j < 8; j++) {
      const u = angle + rand(-1.49, 1.49),
        v = rand(-1.2, 1.2),
        dx = bx + r * Math.sin(u) * Math.cos(v),
        dz = bz + r * Math.cos(u) * Math.cos(v),
        dy = h + 0.89 * r * Math.sin(v);
      if (!blossom && j === 1) {
        ball(crown, "#fa4934", dx, dy, dz, 0.138, 0.156, 0.142, true);
        sprig(
          crown,
          "#3b8b36",
          dx + 0.061,
          dy + 0.158,
          dz,
          0.109,
          0.044,
          0.062,
        ).rotation.z = 0.536;
      } else {
        const color = pick(colors);
        if (blossom && j === 1) {
          const blossom = daisy(
            crown,
            dx,
            dy,
            dz,
            "#ffe5e2",
            0.108,
            5,
            "#ffc269",
          );
          blossom.rotation.y = u;
        } else {
          const accent = blossom ? petal : sprig;
          const l = accent(crown, color, dx, dy, dz, 0.093, 0.171, 0.089);
          l.rotation.set(-v, u, u + 0.52);
        }
      }
    }
  }
  if (!backdrop) bake(crown);
}
const rails = [
  ["#cc7744", "#e89752"],
  ["#42998e", "#7ad2b9"],
  ["#bf5d68", "#f98988"],
];
export function bedCenter(i: number) {
  if (i >= 6)
    return {
      x: 4.25 + (i % 2) * 2.34,
      z: 9.24 + Math.floor((i - 6) / 2) * 2.14,
    };
  return { x: 3.59 + (i % 2) * 2.02, z: 2.931 + Math.floor(i / 2) * 1.97 };
}

export function gardenBed(a: Area, i: number, palette = 0) {
  let bed = a.things.find((o) => o.id === "plot" + i);
  if (!bed) {
    const { x, z } = bedCenter(i);
    const node = group(a.root, x, 0, z);
    ao(node, 0, 0, 1.59, 1.37);
    bed = add(a, node, "plot" + i, "حوض زراعة", x, z, 1.918, 1.845);
  }
  const q = bed.node;
  if (q.userData.palette === palette) return bed;
  q.userData.palette = palette;
  const old = q.getObjectByName("bed-frame") as T.Mesh | undefined;
  if (old) {
    old.geometry.dispose();
    old.removeFromParent();
  }
  const [side, top] = rails[palette] ?? rails[0];
  box(q, "#914927", 0, 0.113, 0, 1.798, 0.229, 1.61, 0.097);
  for (const s of [-1, 1]) {
    box(q, side, s * 0.88, 0.149, 0, 0.113, 0.295, 1.709, 0.023);
    box(q, top, 0, 0.149, s * 0.8, 1.816, 0.292, 0.111, 0.024);
    for (const k of [-1, 1])
      box(q, cream, 0.842 * k, 0.155, 0.86 * s, 0.042, 0.042, 0.014);
  }
  for (let j = 0; j < 24; j++) {
    ball(
      q,
      ["#b56538", "#7d4225", "#a2562a"][j % 3],
      0.69 * Math.cos(11 * j + i),
      0.227,
      0.611 * Math.sin(7 * j + i),
      0.089,
      0.064,
      0.086,
      true,
    );
  }
  bake(q)!.name = "bed-frame";
  return bed;
}
export function garden() {
  const a = area(),
    p = a.root;
  // Small fixed ambient-occlusion map in yard coordinates. This retains
  // contact shadows under greenery even when the phone disables shadow maps.
  const contacts = texture(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
  });
  contacts.colorSpace = T.NoColorSpace;
  contacts.repeat.setScalar(80 / 24);
  contacts.offset.setScalar(0.5 - 40 / 24);
  const ink = contacts.image.getContext("2d") as CanvasRenderingContext2D;
  function shade(
    x: number,
    z: number,
    w: number,
    d: number,
    intensity: number,
  ) {
    ink.save();
    ink.translate(128 + (256 * x) / 24, 128 + (256 * z) / 24);
    ink.scale((w * 256) / 24, (d * 256) / 24);
    const shadow = ink.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, "#000");
    shadow.addColorStop(0.5, "#0009");
    shadow.addColorStop(1, "#0000");
    ink.fillStyle = shadow;
    ink.globalAlpha = intensity;
    ink.fillRect(-1, -1, 2, 2);
    ink.restore();
  }
  const lawn = texture(512, 512, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = "#98ce56";
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = pick(["#d6e84a25", "#50ab6525", "#fdec7122", "#51984922"]);
      c.beginPath();
      c.ellipse(
        rand(0, 1024),
        rand(0, 1024),
        rand(2, 44),
        rand(2, 33),
        0,
        0,
        tau,
      );
      c.fill();
    }
  });
  lawn.wrapS = lawn.wrapT = T.RepeatWrapping;
  lawn.repeat.set(9, 9);
  const ground = mesh(
    p,
    new T.PlaneGeometry(80, 80),
    new T.MeshLambertMaterial({ map: lawn, aoMap: contacts }),
  );
  ground.rotation.x = -PI / 2;
  ground.castShadow = false;
  const house = cottage(p);
  add(a, house, "door", "ادخلي المنزل", -1.5, 0.59, 2, 0.85, 1.41);
  add(a, house, "", "", -1.5, -2.48, 8.2, 5.32);
  const geo = group(p);
  const trails = group(p);
  const smoke = Array.from({ length: 5 }, () =>
    ball(trails, "#fff5df", 0, 0, 0, 0.18, 0.164, 0.193),
  );
  for (const o of smoke) {
    o.castShadow = false;
    o.receiveShadow = false;
  }
  const blooms = group(p);
  for (let i = 0; i < 12; i++) {
    const x = rand(-6.18, 6.41),
      z = rand(0.38, 8.53);
    if (Math.abs(x) < 1.6 || (z > 1.7 && x > 2.5)) continue;
    const q = group(blooms, x, 0, z);
    for (const side of [-1, 1]) {
      const wing = petal(
        q,
        i % 2 ? "#ffee89" : "#ff8351",
        side * 0.061,
        0.025,
        0,
        0.064,
        0.087,
        0.018,
      );
      wing.rotation.set(-1.11, 0, side * 0.49);
      const tail = petal(
        q,
        i % 2 ? "#ffab37" : "#ffba62",
        side * 0.048,
        0.012,
        0.072,
        0.045,
        0.056,
        0.014,
      );
      tail.rotation.set(-1.1, 0, side * -0.58);
    }
    ball(q, "#662f21", 0, 0, 0.011, 0.018, 0.018, 0.092, true);
    bake(q, false);
  }
  function path(z: number) {
    return (
      -1.512 +
      1.81 * (1 - Math.cos(Math.min(1, Math.max(0, (z - 1) / 5)) * PI)) * 0.5
    );
  }
  for (let i = 0; i < 23; i++) {
    const z = 1.84 + i * 0.586,
      x = path(z);
    for (let side = -1; side <= 1; side++) {
      const r = rand(0.334, 0.346);
      const o = rod(
        geo,
        pick(["#f5cc89", "#fbd694", "#edb978", "#ffe0a5"]),
        x + side * 0.749 + rand(-0.041, 0.041),
        0.021,
        z + rand(-0.041, 0.041),
        r,
        0.05,
        r + 0.028,
        7,
      );
      o.scale.set(1.059, 1, 0.823);
      o.rotation.y = rand(0, .14);
      shade(o.position.x, o.position.z, r * 1.68, r * 1.43, 0.71);
    }
  }
  for (const [x, z, angle, len] of [
    [-7.12, 6, PI / 2, 26],
    [9, 6, PI / 2, 26],
    [1, -7, 0, 16],
    [1, 19, 0, 16],
  ]) {
    const fence = group(geo, x, 0, z);
    fence.rotation.y = angle;
    for (let i = 0; i < len * 2; i++) {
      const q = group(fence, i * 0.5 - len / 2 + 0.25, 0, 0);
      box(q, "#fff2ca", 0, 0.49, 0, 0.381, 0.93, 0.115);
      rod(q, "#fff2ca", 0, 1.024, 0, 0.014, 0.167, 0.266, 4).rotation.y =
        PI / 4;
    }
    for (const h of [0.319, 0.746])
      box(fence, "#d89c64", 0, h, 0.059, len, 0.12, 0.127);
  }
  for (const [x, z, s, b] of [
    [-5.99, 2.32, 1.23, 1],
    [6.83, 0.41, 1.37, 0],
    [8.24, 7.94, 0.86, 1],
    [-6.83, 8.197, 0.97, 0],
    [3.94, -4.46, 0.98, 1],
  ])
    tree(a, x, z, s, !!b);
  // Group distant scenery into quadrants so culling remains effective.
  const quadrants = Array.from({ length: 4 }, () => group(p));
  for (let i = 0; i < 34; i++) {
    const u = (tau * i) / 34,
      r = rand(23.2, 26.7),
      sector = quadrants[Math.floor((i * 4) / 34)];
    tree(
      a,
      r * Math.sin(u),
      (Math.cos(u) > 0 ? r + 9 : r) * Math.cos(u),
      rand(1, 2.12),
      i % 7 === 1,
      sector,
    );
    ball(
      sector,
      pick(["#5aa974", "#9dc85d", "#62af82"]),
      23 * Math.sin(u),
      -2.47,
      (Math.cos(u) > 0 ? 32 : 23) * Math.cos(u),
      8,
      rand(4, 8),
      9,
      true,
    );
  }
  for (const sector of quadrants) bake(sector, false);
  function bush(x: number, z: number, r: number) {
    shade(x, z, r * 1.75, r * 1.65, 0.88);
    ball(
      geo,
      pick(["#429b48", "#66ad36", "#92c838", "#509f44"]),
      x,
      0.23 * r,
      z,
      r,
      r * 0.927,
      r * 0.884,
      true,
    );
    for (let j = 0; j < 8; j++) {
      const ang = rand(0, tau);
      sprig(
        geo,
        pick(["#86bf38", "#b5d940", "#7fc63e"]),
        x + Math.cos(ang) * r * 0.81,
        r * 0.718,
        z + Math.sin(ang) * r * 0.72,
        0.1,
        0.16,
        0.12,
      ).rotation.set(-0.29, ang, rand(-1, 1));
    }
  }
  for (let i = 0; i < 52; i++) {
    const x = i % 2 === 0 ? rand(-7, 9) : pick([-7, 8.93]),
      z = i % 2 === 0 ? pick([-6.92, 18.95]) : rand(-6.95, 9.1);
    if (Math.abs(x) < 4 && z > 8) continue;
    bush(x, z, rand(0.51, 1.15));
  }
  for (let i = 0; i < 24; i++) {
    const x = pick([rand(-6, -3.315), rand(0.36, 3.11)]);
    bush(x, rand(0.12, 0.626), rand(0.346, 0.644));
  }
  for (let i = 0; i < 1650; i++) {
    const x = rand(-7.5, 9),
      z = rand(-6.8, 10);
    if (
      (x + 4.74) ** 2 / 3.9 + (z - 6.22) ** 2 / 2.44 < 1 ||
      (z < 0.5 && x < 2.6 && x > -5.5) ||
      Math.abs(x - path(z)) < 1.146 ||
      (x > 2.65 && x < 6.93 && z > 1.8 && z < 7.81)
    )
      continue;
    const h = rand(0.05, 0.171);
    for (let j = -1; j <= 1; j++)
      grass(
        geo,
        pick(["#6ab43b", "#cbe742", "#86bd36", "#c5dd4a"]),
        x,
        z,
        h,
        -j * 0.77,
      );
    if (i % 5 === 0)
      petal(
        geo,
        pick(["#ffef90", "#fffcce"]),
        x,
        0.061,
        z,
        0.041,
        0.035,
        0.044,
      ).rotation.x = -1.053;
  }
  bake(geo, false);
  for (const [x, z, r] of [
    [-4.91, 2.24, 1.39],
    [-2.61, 2.23, 0.628],
    [0.74, 1.17, 0.792],
    [3.399, 1.1, 0.786],
    [6.91, 1.354, 1.44],
    [-2.15, 6.85, 0.764],
    [2.95, 8.273, 0.823],
    [-5.98, 4.132, 1.11],
    [7.97, 5.43, 1.13],
    [-4.87, 8.36, 1.36],
  ]) {
    const bunch = group(p, x, 0, z);
    shade(x, z, r * 1.62, r * 1.06, 0.56);
    a.sway.push(bunch);
    for (let i = 0; i < Math.round(22 * r); i++) {
      const dx = rand(-r, r),
        dz = rand(-r * 0.61, r * 0.61),
        h = rand(0.186, 0.559);
      line(bunch, leaf, [dx, 0, dz], [dx + 0.06, h, dz], 0.019);
      for (const s of [-1, 1])
        sprig(
          bunch,
          pick([leaf, "#46993a", "#aace32"]),
          dx + s * 0.069,
          0.112,
          dz,
          0.063,
          0.189,
          0.059,
        ).rotation.set(-0.174, s * 0.58, -s * 0.58);
      daisy(
        bunch,
        dx + 0.06,
        h,
        dz,
        pick(["#ff698a", "#ff3d5f", "#fff6dc", "#ffbc28", "#fff8e1"]),
        rand(0.083, 0.153),
        i % 4 === 1 ? 5 : 6,
      ).rotation.y = rand(-1, 1);
    }
    bake(bunch, false);
  }
  const mail = group(p, 1.269, 0, 2.107);
  mail.rotation.y = -0.24;
  ao(mail, 0, 0, 0.61);
  box(mail, wood, 0, 0.599, 0, 0.166, 1.19, 0.167, 0.017);
  box(mail, "#d8874a", 0, 1.104, 0, 0.83, 0.113, 0.695, 0.02);
  arch(mail, "#d63a35", 0, 1.167, -0.331, 0.681, 0.653, 0.663);
  arch(mail, "#ff6551", 0, 1.19, 0.342, 0.594, 0.578, 0.04);
  box(mail, dark, 0, 1.528, 0.403, 0.424, 0.076, 0.038, 0.018);
  box(mail, cream, 0, 1.461, 0.461, 0.333, 0.164, 0.028).rotation.x = -0.613;
  ball(mail, pink, 0, 1.446, 0.483, 0.041);
  box(mail, gold, 0.38, 1.724, 0, 0.049, 0.631, 0.048);
  box(mail, "#f75142", 0.5, 1.995, 0, 0.28, 0.174, 0.075, 0.025);
  bake(mail);
  add(a, mail, "mail", "صندوق البريد", 1.269, 2.107, 0.886, 0.73);
  for (let i = 0; i < 4; i++) gardenBed(a, i);
  const pond = group(p, -4.739, 0, 6.217);
  add(a, pond, "pond", "بركة الزنبق", -4.739, 6.217, 3.48, 2.75);
  ball(pond, "#3fc5cb", 0, 0.008, 0, 1.965, 0.071, 1.531);
  bake(pond, false);
  for (let i = 0; i < 27; i++) {
    const u = (i * tau) / 27,
      r = rand(0.208, 0.381);
    ball(
      pond,
      pick(["#b39277", "#deb78e", "#e5c498", "#9c9279"]),
      1.874 * Math.cos(u),
      0.079,
      1.426 * Math.sin(u),
      r,
      r * 0.724,
      r,
      true,
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = rand(-1.38, 0.432),
      z = rand(-0.816, 0.811);
    rod(pond, "#69ac49", x, 0.095, z, 0.24, 0.031);
    if (i % 2) daisy(pond, x, 0.146, z, pink, 0.189).rotation.x = -1.16;
  }
  bake(pond);
  const ripples = [0, 1, 2].map((i) =>
    ring(pond, "#b2fff1", 0.916, 0.091, 0.11, 0.38, 0.009),
  );
  const petals = group(p);
  for (let i = 0; i < 70; i++)
    petal(
      petals,
      pick(["#fff8a2", "#ffc7d9", cream]),
      rand(-7, 8),
      rand(0, 7),
      rand(-4, 9),
      0.039,
      0.027,
      0.014,
    ).rotation.set(rand(-0.86, 0.26), rand(-1, 1), rand(-1, 1));
  // Instance airborne petals using one moving group
  bake(petals, false);
  // Discard construction pivots once their shapes have been baked.
  const unused: Obj[] = [];
  p.traverse((o) => {
    if (o instanceof T.Group) unused.push(o);
  });
  for (const o of unused.reverse())
    if (!o.children.length) o.removeFromParent();
  a.tick = (t) => {
    smoke.forEach((o, i) => {
      const u = (t * 0.19 + i * 0.2) % 1;
      o.position.set(1.29 + u * u * 1.35, 6.25 + u * 2, -2.03);
      o.scale.setScalar(0.28 * Math.sin(Math.PI * u));
    });
    blooms.children.forEach((o, i) => {
      o.position.y = 0.97 + 0.277 * Math.sin(i + t * 1.36);
      o.rotation.z = 0.46 * Math.sin(t * 2.97 + i);
      o.scale.x = 0.81 + 0.524 * Math.sin(t * 19 + i);
      o.rotation.y = t * 0.79 + i;
    });
    a.sway.forEach(
      (o, i) =>
        (o.rotation.z =
          0.055 * Math.sin(t * 1.548 + i) +
          0.023 * Math.sin(t * 2.21 + i * 0.4)),
    );
    petals.position.set(
      Math.sin(t * 0.43),
      Math.cos(t * 0.693) * 0.369,
      Math.sin(t * 0.66) * 0.643,
    );
    ripples.forEach((o, i) =>
      o.scale.setScalar(((t * 0.48 + i / 3) % 1) * 1.39),
    );
  };
  return a;
}
