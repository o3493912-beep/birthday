import {activity} from "./backend/monitor"
import * as T from "three";
import { s, give, record } from "./state";
import { meals, nutrition, morning } from "./daily";
import { type Area, type Thing } from "./world";
import { Walker, route } from "./controller";
import { group, ball, rod, ring, box, bake, cream, gold } from "./art";
import { fx } from "./audio";
import { $, hud, toast, button, clock, open } from "./ui";
import { item } from "./arabic";
import { camera } from "./engine";
import { type Follow } from "./camera";

type Stage =
  | "idle"
  | "bed"
  | "sleep"
  | "wake"
  | "stove"
  | "cook"
  | "carry"
  | "set"
  | "sit"
  | "ready"
  | "eat";
export function makeRoutine(
  root: T.Group,
  walk: Walker,
  cam: Follow,
  area: () => Area,
  prepare: (sleep: boolean) => void,
  finish: () => void,
  persist: () => boolean,
) {
  let stage: Stage = "idle",
    elapsed = 0,
    food = "",
    starved = 0,
    chew = -1,
    bed: T.Object3D,
    chair: Thing | undefined,
    table: Thing | undefined;
  const pos = root.position,
    spot = new T.Vector3(),
    target = new T.Vector3(),
    start = new T.Vector3(),
    center = new T.Vector3();
  const layer = document.createElement("div");
  layer.id = "routine";
  layer.hidden = true;
  $("ui").append(layer);
  const marker = document.createElement("span");
  marker.id = "newMail";
  marker.textContent = "!";
  marker.hidden = true;
  $("ui").append(marker);
  const stamp = (p: T.Vector3, el: HTMLElement) => {
    p.project(camera);
    if (el === marker && p.z < 1) {
      p.x = T.MathUtils.clamp(p.x, -0.88, 0.88);
      p.y = T.MathUtils.clamp(p.y, -0.6, 0.6);
    }
    el.hidden = p.z > 1 || p.z < -1 || Math.abs(p.x) > 1 || Math.abs(p.y) > 1;
    if (!el.hidden) {
      el.style.left = (p.x + 1) * 50 + "%";
      el.style.top = (1 - p.y) * 50 + "%";
    }
  };
  const scene = root.parent!;
  const plate = group(scene),
    portion = group(plate);
  rod(plate, cream, 0, 0.015, 0, 0.264, 0.033, 0.217, 28);
  rod(plate, gold, 0, 0.036, 0, 0.237, 0.009, 0.232, 28);
  const pancakes = group(portion);
  for (let i = 0; i < 3; i++)
    rod(
      pancakes,
      i % 2 ? "#ffcc82" : "#d98944",
      0,
      0.067 + i * 0.045,
      0,
      0.175,
      0.045,
      0.166,
      24,
    );
  for (let j = -1; j <= 1; j++)
    ball(pancakes, "#e9444b", j * 0.072, 0.202, 0.032 * j, 0.046, 0.055, 0.043);
  const bowl = group(portion),
    cake = group(portion),
    donut = group(portion),
    fruit = group(portion),
    carrot = group(portion),
    milk = group(portion),
    cookie = group(portion);
  rod(bowl, "#43968b", 0, 0.115, 0, 0.205, 0.14, 0.115);
  ring(bowl, cream, 0, 0.184, 0, 0.202, 0.014);
  rod(bowl, "#f8ce92", 0, 0.184, 0, 0.182, 0.012);
  for (let i = -1; i < 2; i++)
    ball(bowl, "#db5057", i * 0.073, 0.194, i * 0.03, 0.042);
  rod(cake, "#854132", 0, 0.127, 0, 0.174, 0.17);
  rod(cake, "#ffe4bc", 0, 0.129, 0, 0.176, 0.035);
  rod(cake, "#fa89a0", 0, 0.22, 0, 0.18, 0.04);
  ball(cake, "#ce4148", 0, 0.26, 0, 0.055);
  ring(donut, "#ce7943", 0, 0.117, 0, 0.128, 0.076);
  ring(donut, "#f2839d", 0, 0.16, 0, 0.128, 0.056);
  for (let j = -1; j <= 1; j++) {
    ball(
      fruit,
      "#ed454a",
      j * 0.106,
      0.136,
      j === 0 ? 0.074 : -0.05,
      0.094,
      0.105,
      0.095,
    );
    ball(
      fruit,
      "#70ae45",
      j * 0.106,
      0.232,
      j === 0 ? 0.074 : -0.05,
      0.066,
      0.019,
      0.044,
    );
    rod(cookie, "#c77c3b", 0, 0.104 + j * 0.04, 0, 0.156, 0.039);
    ball(cookie, "#653228", j * 0.083, 0.17, j === 0 ? 0.068 : -0.04, 0.024);
  }
  rod(carrot, "#eb8333", 0, 0.11, 0, 0.09, 0.32, 0.01).rotation.z = 1.57;
  ball(carrot, "#629945", -0.164, 0.116, 0, 0.069, 0.034, 0.078);
  rod(milk, "#e6f8f8", 0, 0.19, 0, 0.114, 0.3, 0.095);
  rod(milk, cream, 0, 0.345, 0, 0.098, 0.009);
  const dishes = [pancakes, bowl, cake, donut, fruit, carrot, milk, cookie];
  for (const dish of dishes) bake(dish);
  bake(plate);
  plate.visible = false;
  const spare = group(scene);
  box(spare, "#ff9e90", 0, 0.51, 0, 1.5, 0.88, 2.44, 0.15);
  box(spare, cream, 0, 1, -0.76, 1.22, 0.21, 0.53, 0.09);
  bake(spare);
  spare.visible = false;
  const find = (id: string) => area().things.find((o) => o.id === id);
  const walking = () =>
    stage === "bed" ||
    stage === "carry" ||
    stage === "sit" ||
    stage === "stove";
  function step(next: Stage, msg = "", to?: Thing) {
    stage = next;
    elapsed = 0;
    walk.cancel();
    layer.hidden = next === "idle";
    layer.dataset.phase = next;
    $("ui").classList.toggle("busy", !layer.hidden);
    layer.innerHTML =
      (next === "sleep"
        ? '<span id="dream"><i>z</i><i>z</i><i>Z</i></span>'
        : "") +
      (msg ? "<b>" + msg + "</b>" : "") +
      (next === "ready" ? button("eat", "🍴 تناولي " + item(food)) : "") +
      (["carry", "sit", "ready", "set"].includes(next)
        ? button("later", "لاحقًا")
        : "");
    if (to) {
      const path = route(area(), true, pos, to, to);
      if (path) walk.path = path;
      else if (next !== "bed") {
        end();
        toast("اتركي ممرًّا إلى المائدة والموقد.");
        return;
      }
    }
  }
  function end() {
    walk.cancel();
    plate.visible = spare.visible = false;
    step("idle");
    finish();
    persist();
    hud();
  }
  function sleep(forced = false) {
    if (stage === "sleep" || stage === "bed" || stage === "wake") return;
    plate.visible = false;
    s.sleeping = true;activity(forced?"sleep:auto":"sleep:bed");
    prepare(true);
    const obj = find("bed");
    if (!obj) {
      spare.position.set(0, 0, 1.88);
      spare.visible = true;
    }
    bed = obj?.node ?? spare;
    step("bed", forced ? "تعبت كتير، ما بقدر كمّل هيك…" : "حان وقت النوم", obj);
    persist();
  }
  function meal(id = "") {
    if (stage !== "idle" || (id && (!meals(id) || !s.bag[id]))) return;
    prepare(false);
    food = id;
    table = find("table");
    chair = area()
      .things.filter(
        (o) =>
          o.id.startsWith("seat") &&
          table &&
          Math.hypot(o.x - table.x, o.z - table.z) < 2.14,
      )
      .sort(
        (a, b) =>
          pos.distanceTo(a.node.position) - pos.distanceTo(b.node.position),
      )[0];
    if (!id) step("stove", "سأحضّر عصيدة دافئة", find("oven"));
    else carry();
  }
  function carry() {
    const serving =
      food === "Porridge"
        ? bowl
        : food === "Milk"
          ? milk
          : food === "Carrot"
            ? carrot
            : food === "Donut"
              ? donut
              : food === "Cookies"
                ? cookie
                : food === "Strawberry" || food === "Tomato"
                  ? fruit
                  : /pancakes/i.test(food)
                    ? pancakes
                    : cake;
    for (const dish of dishes) dish.visible = dish === serving;
    plate.visible = true;
    portion.scale.setScalar(1);
    step("carry", "إلى المائدة · " + item(food), table);
  }
  function command(key: string) {
    if (stage === "ready" && key === "eat") {
      chew = -1;
      step("eat", "بالهناء والشفاء");
    } else if (
      key === "later" &&
      ["carry", "sit", "ready", "set"].includes(stage)
    ) {
      starved = 0;
      end();
    }
  }
  function time(dt: number) {
    if (stage === "wake" || stage === "sleep" || stage === "bed") return;
    const m = Math.floor(s.time);
    s.time = Math.min(1380, s.time + dt * 1.5);
    s.energy = Math.max(0, (1380 - s.time) / 9);
    s.hunger = Math.max(0, s.hunger - dt * 0.21);
    if (s.time >= 1380 || s.sleeping) {
      sleep(true);
      return;
    }
    if (m !== Math.floor(s.time)) clock();
    if (s.hunger > 15) {
      starved = 0;
      return;
    }
    if (stage !== "idle") return;
    if (starved === 0) {
      toast("جعت كتير… لازم آكل شي!");
      fx("hungry");
    }
    starved += dt;
    if (starved > 14 && !open()) {
      starved = 0;
      meal(Object.keys(s.bag).find((k) => s.bag[k] && meals(k)));
    }
  }
  function update(dt: number, avatar: T.Group) {
    elapsed += dt;
    if (walking() && (walk.path.length === 0 || elapsed > 10)) {
      walk.cancel();
      walk.velocity.set(0, 0, 0);
      if (stage === "bed") {
        target.copy(bed.localToWorld(new T.Vector3(0, 1.29, 0.64)));
        center.copy(bed.position);
        cam.zoom = 5.35;
        cam.angle = bed.rotation.y + 0.32;
        cam.elevation = 1.08;
        fx("sleep");
        step("sleep", "تصبحين على خير يا سما");
      } else if (stage === "stove") {
        fx("mix");
        step("cook", "شوفان وماء دافئ…");
      } else if (stage === "carry") {
        start.copy(plate.position);
        if (table) {
          const toward = new T.Vector3()
            .subVectors(chair?.node.position ?? pos, table.node.position)
            .normalize();
          target.copy(table.node.position).addScaledVector(toward, 0.54);
          target.y = 1.071;
        } else target.copy(pos).add(new T.Vector3(0, 0.75, 0.44));
        step("set", "تفضّلي يا سما");
        fx("place");
      } else step("ready");
    }
    if (stage === "cook" && elapsed > 3) {
      food = "Porridge";
      give(food);
      record("cook");activity("cook:Porridge");
      fx("bake");
      carry();
    }
    if (stage === "sleep" && elapsed >= 6) {
      morning();activity("morning");
      persist();
      hud();
      step("wake", "صباح الخير! الساعة 8:00");
      fx("stand");
    }
    if (stage === "wake" && elapsed >= 1.25) {
      avatar.rotation.x = 0;
      end();
      toast("يوم جديد ورسالة بانتظاركِ");
    }
    if (stage === "sleep" || stage === "wake") {
      const t = ease(stage === "sleep" ? elapsed : 1 - elapsed);
      root.rotation.y = bed.rotation.y;
      avatar.rotation.x = -Math.PI * 0.5 * t;
      avatar.position
        .copy(target)
        .sub(pos)
        .applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y)
        .multiplyScalar(t);
      avatar.position.y += 0.24 * Math.sin(t * Math.PI);
      return t > 0.6 ? "sleep" : "sit";
    }
    if (stage === "carry")
      plate.position
        .copy(new T.Vector3(0, 0.79, 0.46).applyQuaternion(root.quaternion))
        .add(pos);
    if (stage === "set") {
      plate.position.lerpVectors(start, target, ease(elapsed * 1.6));
      if (elapsed > 0.67) step("sit", "لحظة لنستريح", chair);
    }
    if (stage === "ready" || stage === "eat") {
      if (chair) {
        spot.copy(chair.node.localToWorld(new T.Vector3(0, 0.246, 0.09)));
        root.rotation.y = Math.atan2(target.x - spot.x, target.z - spot.z);
        avatar.position.lerp(
          spot
            .sub(pos)
            .applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y),
          1 - Math.exp(-7 * dt),
        );
      } else {
        root.rotation.y = Math.atan2(target.x - pos.x, target.z - pos.z);
        if (!table) plate.position.y = 0.78;
      }
      if (stage === "eat") {
        const i = Math.floor(elapsed / 0.9);
        if (chew !== i) {
          chew = i;
          fx("eat");
        }
        portion.scale.setScalar(Math.max(0, 1 - elapsed / 3.6));
        if (elapsed > 3.6) {
          give(food, -1);
          s.hunger = Math.min(100, s.hunger + nutrition(food));
          record("eat");activity("eat:"+food);
          starved = 0;
          end();
          toast("الحمد لله");
          fx("reward");
          return "cheer";
        }
        return chair ? "eat" : "bite";
      }
      return chair ? "sit" : "";
    }
    return stage === "cook" ? "cook" : stage === "set" ? "reach" : "";
  }
  function markers() {
    const mailbox = s.place === "garden" && s.mailDay !== s.day && find("mail");
    if (mailbox) stamp(spot.set(mailbox.x, 2.04, mailbox.z), marker);
    else marker.hidden = true;
    if (stage === "sleep")
      stamp(bed.localToWorld(new T.Vector3(0.34, 2, -0.85)), $("dream"));
  }
  return {
    sleep,
    meal,
    command,
    time,
    update,
    markers,
    walking,
    get busy() {
      return stage !== "idle";
    },
    get hungry() {
      return starved > 0 && starved < 3;
    },
    get holding() {
      return stage === "carry";
    },
    get focus() {
      if (stage === "sleep" || stage === "wake") return center;
      if ((stage === "ready" || stage === "eat") && chair)
        return center.lerpVectors(chair.node.position, target, 0.42);
      return pos;
    },
  };
}
function ease(t: number) {
  return T.MathUtils.smoothstep(t, 0, 1);
}
