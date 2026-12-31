import * as T from "three";
import { visitor, guestName } from "./vendorInterior";
import { daisy } from "./art";
import { area, add } from "./world";
import {
  ball,
  box,
  group,
  rod,
  ring,
  arch,
  bake,
  cream,
  gold,
  wood,
  dark,
  teal,
  pink,
  tube,
  ao,
} from "./art";
import { s } from "./state";
import { chapter } from "./lanterns";
import { camera } from "./engine";
import { fx } from "./audio";
import { toast, hud, open } from "./ui";
let race = 0,
  elapsed = 0;
const course = [
  [-3, 1],
  [2, 0],
  [5, 4],
  [-3, 5],
  [-5, -0.6],
  [0, 1],
];
export function startRace() {
  race = 1;
  elapsed = 0;
  fx("unlock");
}
export function resetRace() {
  race = 0;
  document.getElementById("chase")?.remove();
}
export function square() {
  const a = area(),
    p = a.root;
  a.expanded = true;
  a.plaza = true;
  const stone = group(p);
  box(stone, "#87b998", 0, -0.38, 0, 66, 0.55, 66);
  box(stone, "#e3b27f", 0, -0.12, 1.5, 17, 0.24, 11.7, 0.09);
  for (let j = -4; j <= 4; j++)
    for (let i = -6; i <= 6; i++)
      box(
        stone,
        (i + j) % 3 ? "#f7d4a1" : "#f2c592",
        i * 1.25 + (j % 2) * 0.32,
        0,
        1.5 + j * 1.2,
        1.22,
        0.033,
        1.17,
        0.014,
      );
  for (let i = 0; i < 3; i++)
    ring(stone, [teal, cream, wood][i], 0, 0.018, 1.2, 2.35 - i * 0.11, 0.049);
  for (let i = 0; i < 24; i++) {
    const r = i * 2.4,
      x = 12 * Math.cos(r),
      z = 11 * Math.sin(r) + 1;
    rod(stone, wood, x, 1, z, 0.24, 2);
    for (let j = 0; j < 3; j++) {
      rod(
        stone,
        j % 2 ? "#418875" : "#306960",
        x,
        2 + j,
        z,
        0.07,
        2.8,
        1.75 - j * 0.35,
        9,
      );
      rod(stone, "#fff9ee", x, 2.45 + j, z, 0.04, 2.1, 1.28 - j * 0.3, 9);
    }
  }
  for (let i = 0; i < 12; i++) {
    const theta = (i * Math.PI) / 6;
    const petal = ball(
      stone,
      i % 2 ? "#f6b451" : "#e78965",
      Math.sin(theta) * 1.24,
      0.024,
      1.2 + Math.cos(theta) * 1.24,
      0.19,
      0.017,
      0.68,
    );
    petal.rotation.y = theta;
  }
  rod(stone, teal, 0, 0.035, 1.2, 0.64, 0.018, 0.64, 32);
  ring(stone, cream, 0, 0.049, 1.2, 0.52, 0.032);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = d * (1.32 + i * 0.172);
      ball(
        stone,
        i % 2 ? "#488a59" : "#74b863",
        x,
        0.21,
        -2.43,
        0.32,
        0.35,
        0.35,
      );
      daisy(stone, x, 0.53, -2.19, i % 2 ? cream : pink, 0.17);
    }
    for (const z of [-0.98, 4.68]) {
      const x = d * 5.64;
      rod(stone, dark, x, 1.18, z, 0.065, 2.4);
      rod(stone, dark, x, 0.2, z, 0.16, 0.4, 0.23);
      rod(stone, "#ffe791", x, 2.62, z, 0.23, 0.56, 0.18, 6);
      rod(stone, teal, x, 3, z, 0.01, 0.34, 0.35, 6);
      for (let j = -3; j <= 3; j++)
        daisy(stone, x + j * 0.19, 0.22, z + 0.24, j % 2 ? pink : gold, 0.19);
    }
  }
  bake(stone, false);
  const residents = Array.from(
    { length: 3 },
    (_, i) => (s.day + i * 3) % 8,
  ).map((n, i) => {
    const crowd = area(),
      person = visitor(crowd, n, false, i % 2);
    p.add(crowd.root);
    person.base.scale.setScalar(0.82);
    const neighbor = add(
      a,
      person.base,
      "pal:" + n,
      guestName(n),
      0,
      0,
      0,
      0,
      1.6,
    );
    return { person, neighbor };
  });
  const palette = [teal, pink, "#f28a47", "#7982d0"];
  ["cafe", "dessert", "garden", "home"].forEach((name, i) => {
    const x = [-5.35, 5.35, -7.1, 7.1][i],
      z = i < 2 ? -2.73 : 2.25;
    const b = group(p, x, 0, z),
      c = palette[i];
    b.rotation.y = i < 2 ? 0 : i === 2 ? Math.PI / 2 : -Math.PI / 2;
    box(b, c, 0, 1.5, 0, 3.65, 3, 1.64, 0.12);
    arch(b, dark, 0, 0.04, 0.86, 1.18, 2.28, 0.14);
    arch(b, wood, 0, 0.05, 0.96, 1, 2.14, 0.08);
    ball(b, gold, 0.32, 1.1, 1.07, 0.086);
    for (const d of [-1, 1]) {
      arch(b, cream, 1.15 * d, 0.95, 0.85, 0.81, 1.19, 0.12);
      arch(b, "#ffca63", 1.15 * d, 1, 0.94, 0.64, 1.02, 0.05);
      box(b, wood, 1.15 * d, 1.49, 1, 0.04, 1, 0.06);
      box(b, cream, 1.15 * d, 0.91, 1, 0.99, 0.2, 0.36, 0.05);
      for (let j = -2; j <= 2; j++)
        ball(b, j % 2 ? pink : "#619443", 1.15 * d + j * 0.16, 1.06, 1.14, 0.1);
    }
    for (let j = -6; j <= 6; j++) {
      box(
        b,
        j % 2 ? c : cream,
        j * 0.28,
        2.46,
        1.08,
        0.28,
        0.13,
        1,
        0.02,
      ).rotation.x = 0.38;
      ball(b, j % 2 ? c : cream, j * 0.28, 2.24, 1.52, 0.143, 0.154, 0.08);
    }
    for (let k = 0; k < 4; k++)
      box(
        b,
        k === 3 ? cream : dark,
        0,
        3 + k * 0.23,
        0,
        4.04 - k * 0.49,
        0.29,
        2.14 - k * 0.38,
        0.07,
      );
    ring(b, gold, 0, 3.04, 1.21, 0.47, 0.07, false);
    ball(b, "#fff2d6", 0, 3.04, 1.19, 0.48, 0.48, 0.09);
    if (i === 0) {
      rod(b, wood, 0, 3, 1.32, 0.22, 0.26, 0.14);
      ring(b, wood, 0.21, 3, 1.32, 0.097, 0.033, false);
    } else if (i === 1) {
      rod(b, pink, 0, 2.99, 1.31, 0.22, 0.26, 0.16);
      ball(b, cream, 0, 3.14, 1.31, 0.22, 0.14, 0.14);
      ball(b, "#cf3351", 0, 3.29, 1.31, 0.066);
    } else {
      for (let n = 0; n < 5; n++)
        ball(
          b,
          c,
          0.16 * Math.sin(n * 1.257),
          3.04 + 0.16 * Math.cos(n * 1.257),
          1.31,
          0.135,
        );
      ball(b, gold, 0, 3.04, 1.4, 0.108);
    }
    bake(b);
    add(
      a,
      b,
      "gate-" + name,
      ["المقهى", "الحلويات", "المزرعة", "بيت سما"][i],
      x,
      z,
      i < 2 ? 3.8 : 1.94,
      i < 2 ? 2 : 3.8,
      1.36,
    );
  });
  const tree = group(p, 0, 0, -1.79);
  add(a, tree, "beacon", "شجرة الأمنيات", 0, -1.79, 2.1, 2.1, 1.45);
  rod(tree, wood, 0, 1.5, 0, 0.2, 3, 0.36);
  rod(tree, "#c16e51", 0, 0.23, 0, 1.1, 0.45, 0.94, 16);
  ring(tree, gold, 0, 0.45, 0, 1.08, 0.074);
  ao(tree, 0, 0, 3, 2);
  const lamps: T.Group[] = [];
  const amber = new T.PointLight(0xff943b, 0, 7);
  amber.position.set(0, 1.82, -.12);
  p.add(amber);
  const skyLights:T.Group[]=[];
  for (let i = 0; i < 8; i++) {
    const d = (i * Math.PI) / 4,
      x = Math.sin(d) * 1.55,
      z = Math.cos(d) * 1.35,
      h = 3.36 + (i % 2) * 0.67;
    tube(tree, wood, 0.117, [0, 1.2, 0], [x * 0.54, 2.33, z * 0.57], [x, h, z]);
    ball(tree, i % 2 ? "#348269" : "#4ba382", x, h, z, 1.07, 0.77, 1);
    ball(tree, cream, x, h + 0.4, z, 0.96, 0.46, 0.88);
    const lamp = group(p, x, h - 1.47, z - 1.79);
    lamps.push(lamp);
    rod(lamp, gold, 0, 0.49, 0, 0.019, 1);
    ball(lamp, i % 2 ? pink : "#ffa538", 0, 0, 0, 0.2, 0.29, 0.2);
    for (const y of [-0.22, 0.22]) rod(lamp, gold, 0, y, 0, 0.16, 0.075);
    rod(lamp, pink, 0, -0.35, 0, 0.024, 0.2, 0.045);
    bake(lamp);
    const floating=group(p);
    rod(floating,i%2?"#ffa03d":"#ff6079",0,0,0,.16,.42,.12,8);
    ring(floating,gold,0,-.21,0,.12,.023);
    ball(floating,cream,0,-.19,0,.069,.1,.069);
    bake(floating,false);
    skyLights.push(floating);
  }
  const banner = group(p, 0, 3.7, -1.3);
  for (let i = -8; i <= 8; i++)
    rod(
      banner,
      palette[(i + 8) % 4],
      i * 0.43,
      0.012 * i * i,
      0,
      0.19,
      0.51,
      0.01,
      3,
    );
  bake(banner);
  bake(tree);
  const cart = group(p, 3.9, 0, 1.75);
  box(cart, wood, 0, 0.71, 0, 1.95, 0.65, 1, 0.07);
  for (const d of [-1, 1]) {
    ring(cart, dark, d * 0.7, 0.41, 0.55, 0.39, 0.074, false);
    for (let j = 0; j < 4; j++)
      box(cart, gold, d * 0.7, 0.41, 0.56, 0.74, 0.052, 0.056).rotation.z =
        j * 0.785;
    rod(cart, wood, d * 0.92, 1.6, -0.44, 0.05, 1.6);
  }
  for (let i = -4; i <= 4; i++) {
    box(
      cart,
      i % 2 ? cream : pink,
      i * 0.24,
      2.26,
      0,
      0.24,
      0.12,
      1.42,
      0.03,
    ).rotation.x = 0.22;
    for (let j = -1; j <= 1; j++)
      ball(cart, i % 2 ? "#e9573a" : "#ffbe42", i * 0.2, 1.1, j * 0.27, 0.126);
  }
  bake(cart);
  add(a, cart, "parcel", "سلّمي سلّة", 3.9, 1.75, 2, 1.22);
  const projects = ["mill", "hive", "stage"].map((key, i) => {
    const x = [-5.7, 6.3, 0][i],
      z = [5.5, 5.6, 6.1][i];
    const node = group(p, x, 0, z),
      model = group(node),
      plot = group(node),
      wheel = group(model, 0, 2.12, -0.8);
    add(
      a,
      node,
      "build:" + key,
      ["طاحونة الريح", "منحل الزهور", "مسرح القمر"][i],
      x,
      z,
      i === 2 ? 2.6 : 1.55,
      1.35,
    );
    rod(plot, wood, 0, 0.5, 0, 0.06, 1);
    box(plot, dark, 0, 1, 0, 1, 0.69, 0.14, 0.08);
    for (const sign of [-1, 1])
      box(plot, cream, 0, 1, -0.08, 0.46, 0.09, 0.055).rotation.z =
        (sign * Math.PI) / 4;
    bake(plot);
    const base = group(model);
    if (i === 0) {
      rod(base, cream, 0, 1.23, 0, 0.46, 2.46, 0.85, 16);
      rod(base, "#d35d53", 0, 2.8, 0, 0.035, 0.91, 0.86, 12);
      for (let k = 0; k < 4; k++) {
        const arm = group(wheel);
        arm.rotation.z = (k * Math.PI) / 2;
        box(arm, wood, 0, 0.62, 0, 0.088, 1.24, 0.1);
        box(arm, gold, 0.11, 0.79, 0.01, 0.22, 0.84, 0.07);
      }
      ball(wheel, teal, 0, 0, -0.1, 0.2);
      bake(wheel);
    } else if (i === 1) {
      for (let n = 0; n < 7; n++)
        rod(
          base,
          n % 2 ? "#ffac25" : "#ffda73",
          0,
          0.36 + n * 0.19,
          0,
          0.64 - n * n * 0.012,
          0.225,
          0.69 - n * n * 0.012,
          16,
        );
      ball(base, dark, 0, 0.58, -0.6, 0.19, 0.21, 0.09);
      for (let j = -3; j <= 3; j++)
        daisy(base, j * 0.25, 0.26, -0.72, j % 2 ? pink : cream, 0.165);
    } else {
      rod(base, wood, 0, 0.23, 0, 1.4, 0.46, 1.5, 16);
      for (const d of [-1, 1]) rod(base, cream, d * 1.1, 1.24, 0, 0.084, 2.22);
      rod(base, "#6b4778", 0, 2.44, 0, 0.12, 0.8, 1.62, 12);
      for (let j = -5; j <= 5; j++)
        ball(base, j % 2 ? pink : gold, j * 0.23, 2.02, -0.4, 0.093);
    }
    bake(base);
    return (t: number) => {
      model.visible = !!s.garden[key];
      plot.visible = !model.visible;
      wheel.rotation.z = t * 0.84;
    };
  });
  const star = group(p);
  for (let i = 0; i < 5; i++) {
    const arm = group(star);
    arm.rotation.z = i * 1.257;
    rod(arm, gold, 0, 0.16, 0, 0.015, 0.38, 0.18, 5);
  }
  ring(star, cream, 0, 0, 0, 0.42, 0.023, false);
  bake(star);
  a.tick = (t) => {
    residents.forEach(({ person: guest, neighbor }, i) => {
      const phase = t * 0.32 + i * 2.094;
      guest.base.position.set(
        Math.sin(phase) * 2.86,
        0.03,
        2.37 + Math.cos(phase) * 2.1,
      );
      neighbor.x = guest.base.position.x;
      neighbor.z = guest.base.position.z;
      guest.stroll(
        t + i,
        Math.atan2(2.86 * Math.cos(phase), -2.1 * Math.sin(phase)),
      );
      guest.base.visible = !race;
    });
    projects.forEach((fn) => fn(t));
    banner.visible = !!s.done.garland;
    const lit=chapter();
    amber.intensity=lit*(s.time>1030?1.55:.5);
    skyLights.forEach((light,i)=>{
      light.visible=lit===8&&!race;
      if(!light.visible)return;
      const u=(t*.09+i/8)%1;
      light.position.set(Math.sin(i*3.88)*3.2+.32*Math.sin(t+i),.5+u*6,-1.1+Math.cos(i*3.88)*2.2);
      light.scale.setScalar(Math.min(1,u*7,(1-u)*7));
      light.rotation.z=.14*Math.sin(i+t);
    });
    lamps.forEach((l, i) => {
      l.visible = i < lit;
      l.rotation.z = 0.15 * Math.sin(t * 2 + i);
    });
    star.visible = !!race;
    if (race) {
      const [x, z] = course[race - 1];
      star.position.set(x, 1 + 0.14 * Math.sin(t * 4), z);
      star.rotation.y = t * 2;
    }
  };
  return { a, walls: [] as T.Group[] };
}
const v = new T.Vector3();
export const targetStar = () => course[race - 1];
export function chase(dt: number, pos: T.Vector3, finish: () => void) {
  if (!race) return;
  let tag = document.getElementById("chase");
  if (!tag) {
    tag = document.createElement("button");
    tag.id = "chase";
    tag.dataset.do = "chase";
    document.getElementById("ui")!.append(tag);
  }
  tag.hidden = open();
  if (open()) return;
  elapsed += dt;
  const [x, z] = targetStar();
  v.set(x, 1.55, z).project(camera);
  tag.style.left = Math.max(16, Math.min(84, 50 + v.x * 50)) + "%";
  tag.style.top = Math.max(24, Math.min(71, 50 - v.y * 50)) + "%";
  tag.textContent = "⭐ " + race + "/6 · " + Math.ceil(35 - elapsed) + " ث";
  if (elapsed >= 35) {
    resetRace();
    return toast("انتهى الوقت! عودي للشجرة لتجربي مجددًا");
  }
  if (Math.hypot(x - pos.x, z - pos.z) < 0.7) {
    fx("pick");
    if (++race <= course.length) return;
    s.done.bestRace = Math.min(s.done.bestRace || 999, Math.ceil(elapsed * 10));
    s.done.festival = (s.done.festival || 0) + 1;
    const prize = !s.daily.race;
    if (prize) {
      s.daily.race = 1;
      s.crystals++;
      s.xp += 15;
    }
    resetRace();
    finish();
    hud();
    fx("reward");
    toast(
      prize
        ? "مهرجان مضيء! 💎 +1 · خبرة +15"
        : "نجحتِ! أفضل وقت " + s.done.bestRace / 10 + " ث",
    );
  }
}
