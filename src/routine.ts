import { activity } from "./backend/monitor";
import * as T from "three";
import { s, record } from "./state";
import {plantLabel} from "./plots";
import { morning } from "./daily";
import { mealInfo, hungryLine, period, dishes as menuMeals } from "./meals";
import { type Area, type Thing } from "./world";
import { Walker, route } from "./controller";
import { group, ball, rod, ring, box, bake, cream, gold } from "./art";
import { fx } from "./audio";
import { $, hud, toast, button, clock, open } from "./ui";

import { camera } from "./engine";
import { type Follow } from "./camera";

type Stage =
  | "dash" | "grab" | "supper"
  | "idle"
  | "bed"
  | "sleep"
  | "wake"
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
  const speech = document.createElement("div");
  speech.id = "speech";
  speech.hidden = true;
  $("ui").append(speech);
  let bubbleTime = 0,
    lastPeriod = -1;
  function say(line: string) {
    speech.textContent = line;
    bubbleTime = 4.5;
  }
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
  const dishes = menuMeals.map((meal, i) => {
    const food = group(portion);
    if ([4, 6, 8].includes(i)) {
      rod(food, "#43968b", 0, 0.115, 0, 0.205, 0.14, 0.115);
      ring(food, cream, 0, 0.184, 0, 0.202, 0.014);
      rod(food, i === 6 ? "#eda045" : "#db6640", 0, 0.184, 0, 0.182, 0.012);
      if (i === 8)
        for (let k = 0; k < 7; k++)
          ring(
            food,
            "#ffce62",
            Math.sin(k) * 0.08,
            0.21 + k * 0.004,
            Math.cos(k) * 0.08,
            0.059,
            0.016,
          );
    } else if (i === 2 || i === 7) {
      for (let n = 0; n < 4; n++)
        box(
          food,
          ["#c88741", "#81b747", "#ffb734", "#eeb362"][n],
          0,
          0.08 + n * 0.042,
          0,
          0.32,
          0.05,
          0.248,
          0.018,
        );
    } else if (i === 5) {
      ball(food, "#ea7544", 0, 0.11, 0, 0.161, 0.07, 0.089);
      rod(food, "#df6c42", -0.159, 0.11, 0, 0.07, 0.09, 0.008, 3).rotation.z =
        1.57;
      ball(food, "#462a21", 0.105, 0.166, 0, 0.014);
    } else if (i !== 3) {
      ball(food, "#fffbed", 0, 0.073, 0, 0.166, 0.04, 0.141);
      ball(food, i === 1 ? gold : "#b0bb57", 0, 0.112, 0, 0.078, 0.043, 0.064);
    }
    const count = i === 3 ? 18 : 5;
    for (let j = 0; j < count; j++) {
      const r = i === 3 ? 0.05 + j * 0.007 : 0.143;
      ball(
        food,
        j % 2 ? "#76ad44" : i === 0 ? "#3e483c" : "#d85032",
        Math.sin(j * 2.4) * r,
        [4, 6, 8].includes(i) ? 0.205 : i === 3 ? 0.154 - 0.003 * j : 0.104,
        Math.cos(j * 2.4) * r,
        i === 3 ? 0.062 : 0.029,
      );
    }
    bake(food);
    return food;
  });
  bake(plate);
  plate.visible = false;
  const spare = group(scene);
  box(spare, "#ff9e90", 0, 0.51, 0, 1.5, 0.88, 2.44, 0.15);
  box(spare, cream, 0, 1, -0.76, 1.22, 0.21, 0.53, 0.09);
  bake(spare);
  spare.visible = false;
  const find = (id: string) => area().things.find((o) => o.id === id);
  let panic=false;
  const quilt=group(scene);
  for(let i=-5;i<=5;i++){
    const h=.19+.49*Math.cos(i*.28);
    box(quilt,i%2?"#b94962":"#cf5966",i*.17,h/2,0,.206,h,1.97,.085);
    box(quilt,cream,i*.17,h-.03,-.85,.206,.11,.22,.045);
  }
  bake(quilt); quilt.visible=false;
  const walking = () => stage==="dash" || stage === "bed" || stage === "carry" || stage === "sit";
  function step(next: Stage, msg = "", to?: Thing) {
    if (msg) say(msg);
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
      (next === "ready"
        ? button("eat", "🍴 تناولي " + (mealInfo(food)?.name || "وجبة خفيفة"))
        : "") +
      (!panic && s.time < 1380 && ["carry", "sit", "ready", "set"].includes(next)
        ? button("later", "لاحقًا")
        : "");
    if (to) {
      const path = route(area(), true, pos, to, to);
      if (path) walk.path = path; else if(panic){chair=table=undefined;}
      else if (s.time >= 1380 && next === "carry") {
        chair = table = undefined;
      } else if (s.time >= 1380 && next === "sit") {
        chair = undefined;
      } else if (next !== "bed") {
        end();
        toast("اتركي ممرًّا إلى المائدة والموقد.");
        return;
      }
    }
  }
  function end() {
    walk.cancel();
    panic=plate.visible = spare.visible = false;
    step("idle");
    finish();
    persist();
    hud();
  }
  function sleep(forced = false) {
    if (stage === "sleep" || stage === "bed" || stage === "wake") return;
    if (!s.sleeping && s.hunger < 25) {
      if (!forced) {
        say("لازم آكل قبل النوم");
        return;
      }
      prepare(false);
      step("supper", "وقت العشاء قبل النوم");
      const available = menuMeals.filter(
        (d) => d.slot === 2 && s.pantry[d.id] && d.fill + s.hunger >= 25,
      );
      layer.innerHTML =
        "<b>العشاء قبل النوم</b>" +
        (available.length
          ? available
              .map((d) => button("late:" + d.id, d.icon + " " + d.name))
              .join("")
          : button("late:rescue", "🥣 حساء الطوارئ · شبع 25 فقط"));
      return;
    }
    plate.visible = false;
    s.sleeping = true;
    activity(forced ? "sleep:auto" : "sleep:bed");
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
  function meal(id: string) {
    if (
      stage !== "idle" ||
      (id !== "rescue" && (mealInfo(id)?.slot !== period() || !s.pantry[id]))
    )
      return;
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
    if(panic){
      step("dash","خلص ما فيني أتحمّل! أنا كتير جوعانة، رح حضّر أكلي لحالي وما رح استنّاكي!",find("fridge"));
      fx("hungry");
    } else carry();
  }
  function carry() {
    const serving =
      dishes[food === "rescue" ? 6 : menuMeals.findIndex((d) => d.id === food)];
    for (const dish of dishes) dish.visible = dish === serving;
    plate.visible = true;
    portion.scale.setScalar(1);
    step("carry", panic?"":"إلى المائدة · " + (mealInfo(food)?.name || "حساء"), table);
  }
  function command(key: string) {
    if (stage === "supper" && key.startsWith("late:")) {
      stage = "idle";
      meal(key.slice(5));
      return;
    }
    if (stage === "ready" && key === "eat") {
      chew = -1;
      step("eat", "بالهناء والشفاء");
    } else if (
      !panic && key === "later" &&
      ["carry", "sit", "ready", "set"].includes(stage)
    ) {
      starved = 0;
      end();
    }
  }
  function time(dt: number) {
    if (stage !== "idle") return;
    if(s.hunger<=0&&!s.sleeping){
      panic=true;
      const available=menuMeals.filter(d=>d.slot===period()&&s.pantry[d.id]).sort((a,b)=>a.fill-b.fill);
      meal(available[0]?.id??"rescue");
      return;
    }
    if (s.time >= 1380 || s.sleeping) {
      sleep(true);
      return;
    }
    const m = Math.floor(s.time);
    s.time = Math.min(1380, s.time + dt * 1.5);
    s.energy = Math.max(0, (1380 - s.time) / 9);
    s.hunger = Math.max(0, s.hunger - dt * 0.115);
    if (s.time >= 1380 || s.sleeping) {
      clock();
      sleep(true);
      return;
    }
    if (m !== Math.floor(s.time)) clock();
    if (s.hunger >= 10) {
      starved = 0;
      lastPeriod = -1;
      return;
    }
    if (starved === 0 || starved > 55 || lastPeriod !== period()) {
      say(hungryLine());
      fx("hungry");
      lastPeriod = period();
      starved = 0;
    }
    starved += dt;
  }
  function update(dt: number, avatar: T.Group) {
    bubbleTime -= dt;
    elapsed += dt;
    if(stage==="grab"&&elapsed>1.45) carry();
    if(stage==="ready"&&panic&&elapsed>.7) command("eat");
    if (walking() && (walk.path.length === 0 || elapsed > 10)) {
      walk.cancel();
      walk.velocity.set(0, 0, 0);
      if(stage==="dash"){step("grab");fx("fridge")} else if (stage === "bed") {
        target.copy(bed.localToWorld(new T.Vector3(0, 1.29, 0.64)));
        center.copy(bed.position);
        cam.zoom = 5.35;
        cam.angle = bed.rotation.y + 0.32;
        cam.elevation = 1.08;
        fx("sleep");
        step("sleep", "تصبحين على خير يا سما");
      } else if (stage === "carry") {
        start.copy(plate.position);
        if (table) {
          const toward = new T.Vector3()
            .subVectors(chair?.node.position ?? pos, table.node.position)
            .normalize();
          target.copy(table.node.position).addScaledVector(toward, 0.54);
          target.y = 1.071;
        } else target.copy(pos).add(new T.Vector3(0, 0.75, 0.44));
        step("set", panic?"":"تفضّلي يا سما");
        fx("place");
      } else step("ready");
    }
    if (stage === "sleep" && elapsed >= 6) {
      morning();
      activity("morning");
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
      quilt.visible=t>.58;
      quilt.position.copy(bed.localToWorld(new T.Vector3(0,.91,.47)));
      quilt.rotation.y=bed.rotation.y;
      quilt.scale.y=ease((t-.58)/.42);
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
      if (elapsed > 0.67) step("sit", panic?"":"لحظة لنستريح", chair);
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
          if (food === "rescue") s.hunger = 25;
          else {
            s.pantry[food]--;
            s.hunger = Math.min(100, s.hunger + mealInfo(food)!.fill);
          }
          s.dirty++;
          record("eat");
          activity("eat:" + food);
          starved = 0;
          end();
          say("الحمد لله");
          fx("reward");
          return "cheer";
        }
        return chair ? "eat" : "bite";
      }
      return chair ? "sit" : "";
    }
    return stage === "dash"?"dash":stage === "grab"?"reach":stage === "set" ? "reach" : "";
  }
  const tags:HTMLButtonElement[]=[];
  function markers(seat?: T.Vector3) {
    for(let i=0;i<Math.max(s.plots.length,tags.length);i++){
      if(!tags[i]){
        const tag=document.createElement("button");
        tag.className="cropHint";tag.dataset.do="go:plot"+i;$("ui").append(tag);tags.push(tag)
      }
      const tag=tags[i], bed=s.place==="garden"&&!open()&&i<s.plots.length&&find("plot"+i);
      const label=bed&&plantLabel(i);
      if(!label||!bed){tag.hidden=true;continue}
      if(tag.textContent!==label){tag.textContent=label;tag.dataset.state=label.slice(0,1)}
      stamp(spot.set(bed.x,1.05,bed.z),tag);
    }
    if (bubbleTime > 0) {
      stamp(spot.copy(seat??pos).setY(2.18), speech);
      speech.style.left="clamp(29vw,"+(spot.x+1)*50+"%,71vw)";
    }
    else speech.hidden = true;
    const mailbox = s.place === "garden" && s.mailDay !== s.day && find("mail");
    if (mailbox) stamp(spot.set(mailbox.x, 2.04, mailbox.z), marker);
    else marker.hidden = true;
    if (stage === "sleep")
      stamp(bed.localToWorld(new T.Vector3(0.34, 2, -0.85)), $("dream"));
  }
  return {
    sleep,
    say,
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
    get sprint(){return stage==="dash"} , get grabbing(){return stage==="grab"}, get holding() {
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
