import { s, give, record } from "./state";
import { item } from "./arabic";
import { modal, button as btn, toast, closeMenu } from "./ui";
import {
  group,
  box,
  ball,
  rod,
  bake,
  ring,
  cream,
  gold,
  pink,
  wood,
  daisy,
  ao,
} from "./art";
import { type Area, add } from "./world";
import { fx } from "./audio";
const animals = ["hen", "lamb"];
const names = ["لوزة", "قطنة"];
const feeds = [
  ["Tomato", "Strawberry"],
  ["Carrot", "Strawberry"],
];
const products = ["Egg", "Wool"];
const capacity = () => (s.garden.bucket ? 4 : 2);
export function farmPanel(id: string) {
  if (id === "spring") {
    modal(
      "نافورة المرج",
      "home",
      '<div class="tile"><i>⛲</i><b>دلو الماء · ' +
        (s.garden.water || 0) +
        "/" +
        capacity() +
        "</b>" +
        btn("farm:fill", "املئي الدلو", s.garden.water === capacity()) +
        "</div>",
    );
    return;
  }
  const i = animals.indexOf(id),
    fed = s.daily[id + "food"],
    water = s.daily[id + "drink"],
    done = s.daily[id];
  modal(
    names[i] + " · " + (i ? "الحَمَل" : "الدجاجة"),
    "home",
    '<div class="strip"><b>' +
      (i ? "🐑" : "🐔") +
      " " +
      (fed ? "شبعت" : "جائعة") +
      "</b><b>" +
      (water ? "ارتوت" : "عطشى") +
      "</b>💧 " +
      (s.garden.water || 0) +
      "/" +
      capacity() +
      '</div><div class="tiles">' +
      feeds[i]
        .map(
          (k) =>
            '<div class="tile"><i>' +
            (
              { Tomato: "🍅", Carrot: "🥕", Strawberry: "🍓" } as Record<
                string,
                string
              >
            )[k] +
            "</i>" +
            item(k) +
            " × " +
            (s.bag[k] || 0) +
            btn(
              "farm:" + id + ":" + k,
              fed ? "✓" : "أطعميها",
              !!fed || !s.bag[k],
            ) +
            "</div>",
        )
        .join("") +
      "</div>" +
      btn(
        s.garden.water ? "farm:" + id + ":drink" : "go:spring",
        water ? "✓ ارتوت" : s.garden.water ? "💧 اسقيها" : "⛲ إلى النافورة",
        !!water,
      ) +
      btn(
        "farm:" + id + ":collect",
        done ? "عودي غداً" : i ? "🧶 اجمعي الصوف" : "🥚 اجمعي بيضتين",
        !!done || !fed || !water,
      ) +
      "<p>اعتني بالاثنتين ليومين لتحصلي على جوهرة. أيام الرعاية المكتملة " +
      (s.done.care || 0) +
      "</p>",
  );
}
export function care(key: string, act: (a: string) => void) {
  const [, id, k] = key.split(":");
  if (id === "fill") {
    s.garden.water = capacity();
    fx("water");
    act("water");
    closeMenu();
    toast("امتلأ الدلو 💧");
    return;
  }
  const i = animals.indexOf(id);
  if (i < 0 || s.daily[id]) return;
  if (k === "collect") {
    if (!s.daily[id + "food"] || !s.daily[id + "drink"]) return;
    s.daily[id] = 1;
    give(products[i], i ? 1 : 2);
    record("produce");
    s.xp += 4;
    const pair = animals.every((a) => s.daily[a]);
    if (pair) {
      record("care");
      if (s.done.care % 2 === 0) s.crystals++;
    }
    closeMenu();
    fx("reward");
    act("cheer");
    toast(
      (i ? "🧶 صوف للمشغل" : "🥚 بيضتان للمطبخ") +
        (pair && s.done.care % 2 === 0 ? " · 💎 +1" : ""),
    );
    return;
  }
  if (k === "drink" && s.garden.water && !s.daily[id + k]) {
    s.garden.water--;
    s.daily[id + k] = 1;
    fx("water");
    act("water");
  } else if (feeds[i].includes(k) && s.bag[k] && !s.daily[id + "food"]) {
    give(k, -1);
    s.daily[id + "food"] = 1;
    fx("eat");
    act("reach");
  }
  farmPanel(id);
}
export function pasture(a: Area) {
  const meadow = group(a.root);
  for (let j = 0; j < 100; j++) {
    const x = ((j * 7.219) % 15) - 6.5,
      z = 10 + (j % 9);
    if (Math.abs(x) > 1.3)
      daisy(meadow, x, 0.12, z, j % 2 ? pink : cream, 0.11).rotation.x = -1.25;
  }
  const hut = group(a.root, 1, 0, 16.7);
  box(hut, "#dd7654", 0, 1, 0, 4.6, 2.1, 2.3, 0.09);
  for (let j = -10; j <= 10; j++)
    box(hut, "#c65d41", j * 0.21, 1, 1.16, 0.036, 2, 0.06);
  for (const d of [-1, 1]) {
    box(hut, cream, d * 2.22, 1, 1.15, 0.15, 2.16, 0.19);
    box(hut, "#522f34", d * 1.02, 0.66, 1.22, 1.32, 1.35, 0.1, 0.06);
    box(hut, cream, d * 1.02, 1.37, 1.28, 1.55, 0.14, 0.15);
    box(hut, "#287c77", d * 1.29, 2.63, 0, 2.94, 0.26, 3.23, 0.065).rotation.z =
      -d * 0.46;
    for (let j = -4; j <= 4; j++)
      box(
        hut,
        "#53aaa2",
        d * 1.29,
        2.76,
        j * 0.34,
        2.94,
        0.065,
        0.09,
      ).rotation.z = -d * 0.46;
  }
  bake(hut);
  hut.rotation.y = Math.PI;
  add(a, hut, "", "", 1, 16.7, 4.7, 2.5);
  const fountain = group(a.root, -3.7, 0, 12);
  rod(fountain, "#d59d7c", 0, 0.29, 0, 1.25, 0.56, 1.1, 32);
  ring(fountain, cream, 0, 0.58, 0, 1.2, 0.11);
  rod(fountain, "#61d5e4", 0, 0.58, 0, 1.15, 0.08);
  rod(fountain, cream, 0, 1, 0, 0.21, 1, 0.35);
  rod(fountain, "#75c2b6", 0, 1.44, 0, 0.68, 0.31, 0.22);
  ring(fountain, cream, 0, 1.6, 0, 0.66, 0.068);
  ball(fountain, gold, 0, 1.79, 0, 0.18);
  add(a, fountain, "spring", "⛲ املئي الدلو", -3.7, 12, 2.45, 2.45);
  for (let j = 0; j < 8; j++)
    rod(
      fountain,
      "#b6f3fc",
      0.61 * Math.cos(j * 0.785),
      1.08,
      0.61 * Math.sin(j * 0.785),
      0.036,
      0.99,
    );
  bake(meadow);
  bake(fountain);
  const pets = animals.map((id, i) => {
    const x = i ? 4 : -1.3,
      z = 13.85;
    const node = group(a.root, x, 0, z),
      body = group(node);
    add(a, node, id, names[i], x, z, 2.18, 2, 1.45);
    const fence=group(node);
    for(const side of [-1,1]){
      for(const j of [-1,0,1]){
        box(fence,wood,side*1.08,.28,j,.085,.56,.085);
        ball(fence,cream,side*1.08,.57,j,.067)
      }
      for(const y of [.17,.41]){
        box(fence,"#d89957",side*1.08,y,0,.075,.092,2);
        box(fence,"#f7ce94",0,y,side,2.16,.092,.075)
      }
    }
    bake(fence);
    body.scale.setScalar(i?.62:.43);
    ao(node, 0, 0, 0.51, 0.39);
    for (const d of [-1, 1]) {
      for (const j of i ? [-1, 1] : [0])
        rod(body, i ? "#804939" : gold, d * 0.27, 0.24, j * 0.35, 0.075, 0.45);
      ball(
        body,
        i ? "#cf9c79" : "#f6bd6c",
        d * 0.49,
        i ? 1.18 : 0.74,
        i ? 0.5 : 0,
        0.24,
        0.14,
        0.24,
      );
    }
    ball(body, cream, 0, 0.75, 0, 0.6, 0.56, 0.69);
    if (i)
      for (let n = 0; n < 15; n++)
        ball(
          body,
          cream,
          Math.sin(n * 2.4) * 0.43,
          0.74 + (n % 3) * 0.17,
          Math.cos(n * 2.4) * 0.44,
          0.26,
        );
    ball(body, i ? "#975e42" : cream, 0, 1.15, 0.52, 0.42, 0.42, 0.39);
    for (const d of [-1, 1]) {
      ball(body, "#28182a", d * 0.17, 1.2, 0.873, 0.057);
      ball(body, "white", d * 0.17, 1.22, 0.917, 0.016);
    }
    if (!i) {
      for (const n of [-1, 0, 1])
        ball(body, "#ed503e", 0, 1.56, 0.51 + n * 0.13, 0.1, 0.13, 0.12);
      ball(body, gold, 0, 1.06, 0.96, 0.145, 0.08, 0.15);
    } else {
      ball(body, "#deb38c", 0, 1.02, 0.87, 0.21, 0.14, 0.14);
      ball(body, pink, 0, 1.071, 1, 0.07, 0.044, 0.039);
    }
    if(!i){
      for(const d of [-1,1]){
        ball(body,"#ee5541",d*.065,.95,.875,.071,.124,.062);
        ball(body,"#c78143",d*.12,.99,-.54,.16,.37,.12).rotation.x=-.54
      }
    }else{
      ring(body,"#dc5550",0,.94,.46,.4,.045);
      ball(body,gold,0,.78,.87,.086)
    }
    bake(body);
    const chicks=i?[]:[-1,1].map(d=>{
      const b=body.clone();node.add(b);b.scale.setScalar(.27);b.position.set(.63*d,0,.22*d);
      ao(node,b.position.x,b.position.z,.28,.23); return b
    });
    const bowl = group(node, 0, 0, -0.93);
    rod(bowl, wood, 0, 0.11, 0, 0.34, 0.22, 0.27);
    const water = rod(bowl, "#6ce3ef", 0, 0.23, 0, 0.3, 0.03);
    return (t: number) => {
      chicks.forEach((c,j)=>{c.rotation.y=3.14+Math.sin(t+j*3); c.rotation.x=.25+.28*Math.sin(t*4+j);c.position.y=Math.abs(Math.sin(t*3+j))*.03});
      body.rotation.y =
        Math.PI + (i ? 0.64 : -0.52) + 0.34 * Math.sin(t * 0.9 + i);
      body.position.y = 0.034 * Math.sin(3 * t);
      body.rotation.x = s.daily[id + "food"] ? 0 : 0.16 * (1 + Math.cos(2 * t));
      water.visible = !!s.daily[id + "drink"];
    };
  });
  const tick = a.tick;
  a.tick = (t) => {
    tick(t);
    for (const pet of pets) pet(t);
  };
}
