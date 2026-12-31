import * as T from "three";
import {
  group,
  bake,
  ball,
  rod,
  line,
  leaf,
  pink,
  Obj,
  box,
  gold,
  cream,
  tau,
} from "./art";
import { bloom, petal, sprig } from "./gardenArt";
import { syncDecor, upgrade, gardenMenu } from "./gardenDecor";
import { pic } from "./cards";
import { s, give, save } from "./state";
import { gardenBed, type Area } from "./world";
import { fx } from "./audio";
import { num, item } from "./arabic";
import { modal, row, button, closeMenu, toast, hud } from "./ui";

const varieties: Record<string, { seed: string; seconds: number }> = {
  Strawberry: { seed: "Berry seed", seconds: 18 },
  Tulip: { seed: "Tulip bulb", seconds: 24 },
  Carrot: { seed: "Carrot seed", seconds: 22 },
  Tomato: { seed: "Tomato seed", seconds: 20 },
  Sunflower: { seed: "Sunflower seed", seconds: 29 },
  Rose: { seed: "Rose cutting", seconds: 34 },
};
type Act = (name: string, time?: number) => void;
const season = (crop: string) => (varieties[crop]?.seconds ?? 18) * 1000;

export function plantLabel(i:number){
 const {crop,water}=s.plots[i];
 if(!crop||crop==="Weeds")return "";
 if(!water)return "💧 اضغطي للسقي";
 const left=Math.ceil((water+season(crop)-Date.now())/1000);
 return left>0?"⏳ "+left+" ث":"✅ جاهز للحصاد";
}
export function stage(i: number) {
  const { crop, water } = s.plots[i];
  if (!crop || crop === "Weeds" || !water) return 0;
  const age = (Date.now() - water) / season(crop);
  return age >= 1 ? 3 : age >= 0.5 ? 2 : 1;
}
export function dispose(obj: Obj) {
  obj.traverse((o) => {
    if (o instanceof T.Mesh && o.material.vertexColors) o.geometry.dispose();
  });
  obj.removeFromParent();
}

function flowering(q: Obj, crop: string) {
  if (crop === "Carrot") {
    rod(q, "#ff8832", 0, 0.137, 0, 0.132, 0.357, 0.025);
    for (const d of [-1, 0, 1])
      ball(q, leaf, d * 0.051, 0.428, 0, 0.052, 0.165, 0.046).rotation.z =
        -d * 0.57;
    return;
  }
  if (crop === "Strawberry") {
    for (const u of [-1, 1]) {
      const b = group(q, 0.128 * u, 0.384, 0.123);
      ball(b, "#fc3b37", 0, 0, 0, 0.126, 0.148, 0.118);
      ball(b, leaf, 0, 0.132, 0, 0.118, 0.037, 0.114, true);
      for (let k = -1; k <= 1; k++)
        ball(
          b,
          "#ffda68",
          k * 0.06,
          0,
          0.109 - Math.abs(k) * 0.013,
          0.013,
          0.018,
          0.013,
          true,
        );
    }
    bloom(q, -0.096, 0.477, -0.124, cream, 0.127, 5);
    return;
  }
  const h = crop === "Sunflower" ? 1.03 : crop === "Tomato" ? 0.865 : 0.711;
  rod(q, leaf, 0, h * 0.5, 0, 0.022, h, 0.033, 6);
  for (const d of [-1, 1]) {
    sprig(
      q,
      "#64ae42",
      d * 0.132,
      0.471,
      -0.019,
      0.092,
      0.192,
      0.067,
    ).rotation.z = -d * 0.956;
  }
  if (crop === "Tomato") {
    for (let k = 0; k < 3; k++) {
      const a = (tau * k) / 3;
      const x = 0.166 * Math.sin(a),
        z = 0.158 * Math.cos(a),
        y = 0.625 - k * 0.065;
      line(q, leaf, [0, y + 0.179, 0], [x, y + 0.108, z], 0.024);
      ball(
        q,
        k === 1 ? "#ff8931" : "#f33c2d",
        x,
        y,
        z,
        0.149,
        0.134,
        0.146,
        true,
      );
      ball(q, "#5c9931", x, y + 0.123, z, 0.099, 0.031, 0.082, true);
    }
    bloom(q, 0, h, 0, "#ffdc4a", 0.102, 5);
  } else if (crop === "Sunflower") {
    const flower = bloom(q, 0, h, 0, "#ffbd1e", 0.337, 13, "#833e21");
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      ball(
        flower,
        gold,
        0.233 * Math.sin(a),
        0.233 * Math.cos(a),
        0.386,
        0.035,
        0.035,
        0.017,
        true,
      );
    }
  } else if (crop === "Rose") {
    const head = group(q, 0, h, 0);
    head.rotation.x = 0.54;
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        r = 0.161 - j * 0.01;
      const sepal = petal(
        head,
        ["#dd214a", "#ff536c", "#ff8493"][j % 3],
        r * Math.sin(a),
        0.057 + j * 0.006,
        r * Math.cos(a),
        0.123 - j * 0.004,
        0.147,
        0.066,
      );
      sepal.rotation.order = "YXZ";
      sepal.rotation.set(0.71 - j * 0.044, a, 0);
    }
    ball(head, "#be2642", 0, 0.211, 0, 0.062, 0.052, 0.062, true);
  } else {
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5;
      ball(
        q,
        j % 2 ? pink : "#ff455f",
        0.081 * Math.sin(a),
        h,
        0.081 * Math.cos(a),
        0.093,
        0.184,
        0.106,
        true,
      ).rotation.z = 0.249 * Math.sin(j);
    }
  }
}

function redraw(node: Obj, crop: string, n: number) {
  const old = node.getObjectByName("crop");
  if (old) dispose(old);
  if (!crop) return;
  const g = group(node, 0, 0.25, 0);
  g.name = "crop";
  const weed = crop === "Weeds";
  if (!weed && n) box(g, "#693620", 0, -0.019, 0, 1.653, 0.049, 1.47, 0.022);
  for (const x of [-0.415, 0.415])
    for (const z of [-0.32, 0.32]) {
      const q = group(g, x, 0, z);
      q.scale.setScalar(
        weed ? 0.816 : n === 3 ? 1 : n === 2 ? 0.789 : n === 1 ? 0.551 : 0.361,
      );
      q.rotation.y = x * z;
      for (let j = 0; j < 6; j++) {
        const a = j * 2.399;
        const l = sprig(
          q,
          weed ? (j % 2 ? "#b29736" : "#899334") : j % 2 ? "#91c938" : leaf,
          0.135 * Math.sin(a),
          0.185,
          0.135 * Math.cos(a),
          weed ? 0.063 : 0.125,
          0.256,
          0.075,
        );
        l.rotation.order = "YXZ";
        l.rotation.set(0.676, a, 0);
      }
      if (weed) {
        line(q, "#91602c", [0, 0, 0], [0.144, 0.537, 0], 0.023);
        line(q, "#91602c", [0.068, 0.262, 0], [-0.13, 0.43, 0], 0.02);
      } else if (n === 2) {
        line(q, leaf, [0, 0, 0], [0, 0.59, 0], 0.024);
        ball(q, "#b4d647", 0, 0.64, 0, 0.089, 0.14, 0.097, true);
      } else if (n === 3) flowering(q, crop);
    }
  bake(g);
  // All crop parts are combined into a single mesh at each stage.
  for (const child of g.children.slice())
    if (child instanceof T.Group) child.removeFromParent();
}

export function refreshPlots(a: Area) {
  syncDecor(a);
  s.plots.forEach(({ crop }, i) => {
    const o = gardenBed(a, i, s.garden.palette ?? 0),
      n = stage(i);
    if (o.node.userData.stage === crop + n) return;
    o.node.userData.stage = crop + n;
    o.name =
      crop === "Weeds"
        ? "أزيلي الأعشاب"
        : !crop
          ? "ازرعي الحوض"
          : (!n ? "اسقي " : n === 3 ? "اجمعي " : "تفقّدي ") + "ال" + item(crop);
    redraw(o.node, crop, n);
  });
}

import { activity } from "./backend/monitor";
export function plot(
  i: number,
  act: Act,
  reward: (id: string, msg: string) => void,
  yard: Area,
) {
  const p = s.plots[i],
    n = stage(i);
  if (p.crop === "Weeds") {
    p.crop = "";
    p.water = 0;
    act("pick");
    fx("pick");
    give("Bouquet");
    reward("clear", "حصلتِ على باقة بريّة");
  } else if (!p.crop) {
    const choices = Object.entries(varieties)
      .map(([crop, { seed, seconds }]) => {
        const owned = s.bag[seed] ?? 0;
        return row(
          '<i style="font-size:32px">' +
            pic(crop) +
            "</i> " +
            item(crop) +
            "<br><small>" +
            num(seconds) +
            " ثانية بعد الريّ</small>",
          button(
            "garden:plant:" + i + ":" + crop,
            owned ? "ازرعي · " + num(owned) : "نفدت الكمية",
            !owned,
          ),
        );
      })
      .join("");
    modal(
      "ماذا نزرع؟",
      "home",
      choices +
        button("shop", "شراء بذور") +
        button("garden:menu", "توسعة الحديقة وتزيينها"),
    );
  } else if (!n) {
    p.water = Date.now();
    act("water", 1.64);
    fx("water");
    activity("water:" + p.crop + ":" + i);
    toast(
      "ارتوت النبتة! موعد الحصاد بعد " + num(season(p.crop) / 1000) + " ثانية",
    );
  } else if (n === 3) {
    give(p.crop, s.garden.soil ? 3 : 2);
    s.xp += 3;
    fx("harvest");
    act("cheer");
    reward(
      "harvest",
      item(p.crop) +
        " × " +
        num(s.garden.soil ? 3 : 2) +
        " · " +
        num(3) +
        " نقاط خبرة",
    );
    const crop = p.crop;
    p.crop = "";
    p.water = 0;
    activity("harvest:" + crop + ":" + i);
  } else {
    const left = Math.max(
      1,
      Math.ceil((p.water + season(p.crop) - Date.now()) / 1000),
    );
    const wait =
      left === 1
        ? "ثانية"
        : left === 2
          ? "ثانيتين"
          : num(left) + (left < 11 ? " ثوانٍ" : " ثانية");
    toast(item(p.crop) + " · الحصاد بعد " + wait);
  }
  refreshPlots(yard);
}

export function gardenAction(key: string, act: Act, yard: Area) {
  const [scope, action, idx, crop] = key.split(":");
  if (scope !== "garden") return false;
  if (action === "menu") gardenMenu();
  else if (action === "plant") {
    const p = s.plots[+idx],
      seed = varieties[crop]?.seed;
    if (s.place !== "garden" || !p || p.crop || !seed || !s.bag[seed])
      return true;
    give(seed, -1);
    p.crop = crop;
    p.water = 0;
    act("pick");
    fx("plant");
    closeMenu();
    toast("زرعتِ ال" + item(crop) + "! المسِي الحوض مرّة أخرى للريّ.");
  } else upgrade(action, act);
  refreshPlots(yard);
  hud();
  save();
  return true;
}
