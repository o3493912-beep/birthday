import * as T from "three";
import { remember } from "./access";
import { scene, camera, renderer, draw, lighting } from "./engine";
import { Area, garden, Thing } from "./world";
import { fitting, workshop, flowers } from "./lifestyle";
import { home, movable, layout } from "./home";
import { makeSama } from "./sama";
import { Follow } from "./camera";
import { keys, Walker, route, close, dist, turn, free } from "./controller";
import {
  s,
  save,
  level,
  give,
  record,
  earn,
  spend,
  stock,
  prices,
  jobs,
} from "./state";
import { plot, gardenAction, dispose, refreshPlots } from "./plots";
import {
  $,
  modal,
  button as btn,
  row,
  toast,
  hud,
  open,
  closeMenu,
  clock,
  prompt,
} from "./ui";

import { recipes as book, cook } from "./kitchen";
import {
  hasTray,
  attachTray,
  updateOrders,
  shopAction,
  shopScene,
} from "./shops";
import { coins, num, item, places, type Place } from "./arabic";
import { fx, setVolume } from "./audio";
import { stick } from "./controller";
import { quality } from "./engine";
import { problem, milestones } from "./state";
import {
  shop,
  fridge,
  bag,
  furniture,
  profile,
  journal,
  settings,
  map,
  costs,
  help,
  furnishings,
} from "./menus";
function contents() {
  return s.place === "annex" ? s.annex : s.items;
}
function domestic() {
  return s.place === "home" || s.place === "annex";
}
function interior() {
  return s.place === "cafe" || s.place === "dessert"
    ? shopScene(s.place)
    : home(
        domestic()
          ? contents()
          : s.place === "decor"
            ? {
                ...layout,
                clock: [1, -3, 0],
                shelf: [2.5, -3, 0],
                fern: [4, -3, 0],
                rug: [1.6, -0.5, 0],
                seat3: [-3, -0.1, 0],
              }
            : {},
        domestic() ? s.style : s.place === "orchard" ? 1 : 2,
        s.wallpaper,
        s.floor,
        s.place,
        s.paints,
      );
}
const colors = ["#ed5550", "#3daba2", "#9660c6"];
let sama = makeSama(colors[s.outfit], s.look),
  room = interior();
const yard = garden(),
  cam = new Follow(),
  walk = new Walker();
const root = new T.Group(),
  pos = root.position;
root.add(sama.root);
attachTray(sama.root);
scene.add(root);
let area: Area = s.inside ? room.a : yard;
scene.add(area.root);
function resetCamera() {
  cam.reset(s.inside);
  if (
    [
      "cafe",
      "dessert",
      "boutique",
      "studio",
      "craft",
      "orchard",
      "decor",
    ].includes(s.place)
  ) {
    cam.zoom = 12.7;
    cam.angle = 0;
    cam.elevation = 0.53;
  }
}
resetCamera();
pos.set(s.x, 0, s.z);
root.rotation.y = s.facing;
const canvas = renderer.domElement;
let editing = false,
  selected = "",
  drag = "",
  action = "",
  until = 0,
  now = 0,
  near: Thing | undefined,
  face: number | undefined;
let sitSpot: T.Vector3 | undefined, original: T.Vector3 | undefined;
const find = (id: string) => area.things.find((o) => o.id === id)!;
function persist() {
  s.x = pos.x;
  s.z = pos.z;
  s.facing = root.rotation.y;
  return save();
}
let beforeFit: Pick<Follow, "angle" | "zoom" | "elevation"> | undefined;
function model(look: typeof s.look) {
  dispose(sama.root);
  sama = makeSama(colors[s.outfit], look);
  root.add(sama.root);
  attachTray(sama.root);
}
function preview(look: typeof s.look) {
  beforeFit ??= { angle: cam.angle, zoom: cam.zoom, elevation: cam.elevation };
  cam.zoom = 4.22;
  cam.elevation = 0.215;
  cam.angle = 0;
  face = 0;
  model(look);
}
function rebuild() {
  dispose(room.a.root);
  room = interior();
  if (s.inside) {
    area = room.a;
    scene.add(area.root);
  }
}
function stop() {
  walk.cancel();
  walk.velocity.set(0, 0, 0);
  keys.clear();
  stick.set(0, 0);
}
function act(name: string, time = 0.85) {
  action = name;
  until = now + time;
}
function reward(id: string, msg: string) {
  const extra = record(id);
  if (extra) fx("reward");
  if (extra) act("cheer", 1.21);
  toast(msg + (extra ? " · مكافأة " + coins(extra) : ""));
}
function travel(place: Place) {
  if (!s.unlocked[place]) return;
  const inside = place !== "garden";
  fx("door");
  stop();
  closeMenu();
  finishEdit();
  scene.remove(area.root);
  s.place = place;
  s.inside = inside;
  if (inside) {
    dispose(room.a.root);
    room = interior();
  }
  area = inside ? room.a : yard;
  scene.add(area.root);
  pos.set(
    inside ? 0 : -1.5,
    0,
    inside ? (place === "cafe" || place === "dessert" ? 1.92 : 2.379) : 2.12,
  );
  if (!free(area, inside, pos.x, pos.z)) pos.set(0, 0, 3.36);
  root.rotation.y = inside ? Math.PI : 0;
  face = undefined;
  near = undefined;
  action = "";
  resetCamera();
  cam.update(2, pos, area, inside ? room.walls : [], false);
  canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 495 });
}
function go(o: Thing) {
  stop();
  closeMenu();
  if (close(o, pos)) {
    interact(o);
    return;
  }
  const path = route(area, s.inside, pos, o, o);
  if (!path) {
    toast("الطريق مسدود. حاولي الاقتراب من جهة أخرى.");
    return;
  }
  walk.path = path;
  walk.target = o;
}
function interact(o: Thing) {
  stop();
  face = Math.atan2(o.x - pos.x, o.z - pos.z);
  const id = o.id;
  act("reach", 0.68);
  if (id === "door" || id === "exit") {
    travel(s.inside ? "garden" : "home");
  } else if (s.place === "cafe" || s.place === "dessert") {
    shopAction("visit:" + id, act, rebuild, (id) => go(find(id)));
  } else if (s.place === "decor") {
    const cost = furnishings[id];
    modal(
      o.name,
      "home",
      btn(
        "furn:" + id,
        contents()[id] ? "في البيت" : "شراء · " + coins(cost),
        !!contents()[id] || s.money < cost,
      ) + btn("furniture", "كل الأثاث"),
    );
  } else if (id.startsWith("display")) {
    const i = +id.slice(-1);
    if (s.place === "orchard") {
      if (!s.daily[id]) {
        give(flowers[i]);
        s.daily[id] = 1;
        fx("pick");
        act("pick");
        toast(item(flowers[i]) + " +1");
      } else toast("تتفتّح الأزهار من جديد غدًا");
    } else if (s.place === "craft") workshop(i, false, act);
    else
      fitting(
        "look:" +
          (s.place === "studio"
            ? ["fabric", "pattern", "cut"]
            : ["hair", "cut", "hat"])[i],
        preview,
      );
  } else if (id === "rug") menu("edit");
  else if (id === "mail") {
    const first = !s.done.mail;
    if (first) {
      give("Berry seed", 3);
      give("Tulip bulb", 2);
      reward("mail", "أضفنا البذور إلى حقيبتك");
    }
    modal(
      "رسالة من جدّتك",
      "journal",
      "<p>حبيبتي سما،</p><p>أصبح بيت الورد لكِ! وضعتُ في الظرف ثلاث بذور فراولة وبصلتين من التوليب. أزيلي الأعشاب من الأحواض الخشبية، ثم ازرعي ما تحبّين واسقيه.</p><p>أنتظر أن أتذوّق أوّل كيكة فراولة من صنع يديكِ.</p><p>مع حبّي، جدّتك</p>" +
        btn("close", first ? "احتفظي بالرسالة" : "إغلاق الرسالة"),
    );
  } else if (id === "pond") {
    if (!s.daily.shell) {
      s.daily.shell = 1;
      give("Shell");
      act("pick");
      fx("pick");
      toast("وجدتِ صدفة لؤلؤية! بيعيها من الحقيبة.");
    } else toast("عودي غدًا للبحث عن صدفة جديدة.");
  } else if (id.startsWith("plot")) plot(+id.slice(4), act, reward, yard);
  else if (id === "fridge") {
    fx("fridge");
    if (!s.done.food) reward("food", "اكتشفتِ مؤونة البيت");
    fridge();
  } else if (id === "oven" || id === "table") recipes();
  else if (id === "sink") {
    if (!s.daily.wash) {
      s.daily.wash = 1;
      earn(4);
      act("pick");
      fx("water");
      toast("صحون نظيفة! ربحتِ 4 Coins");
    } else toast("الصحون نظيفة ولامعة.");
  } else if (id === "closet") {
    modal(
      "خزانة الملابس",
      "face",
      btn("styleShop", "تصفّح الخزانة") +
        ["أحمر الخشخاش", "فيروزي", "بنفسجي الخزامى"]
          .map((c, i) =>
            row(
              c,
              btn(
                "dress:" + i,
                i === s.outfit ? "ترتدينه" : "ارتديه",
                i === s.outfit,
              ),
            ),
          )
          .join(""),
    );
  } else if (id === "night") {
    s.lamp = !s.lamp;
    toast(s.lamp ? "أضأتِ المصباح" : "أطفأتِ المصباح");
  } else if (id === "bed")
    modal(
      "نوم هنيء",
      "moon",
      "<p>هل تودّين النوم حتى الثامنة صباحًا؟ تنتظركِ مهام جديدة وحليب طازج.</p>" +
        btn("sleep", "نامي حتى الصباح") +
        btn("close", "ابقَي مستيقظة"),
    );
  else if (id === "sofa" || id.startsWith("seat")) {
    original = pos.clone();
    sitSpot = o.node.localToWorld(
      new T.Vector3(
        0,
        id === "sofa" ? 0.222 : 0.246,
        id === "sofa" ? 0.256 : 0.117,
      ),
    );
    face = o.node.rotation.y;
    fx("sit");
    act("sit", Infinity);
  } else if (id === "shelf") recipes();
  else if (id === "clock")
    modal(
      "ساعة البندول",
      "sun",
      row("مرور الوقت", btn("toggleTime", s.speed ? "إيقاف" : "تشغيل")),
    );
  else if (id === "fern") {
    if (!s.daily.fern) {
      s.daily.fern = 1;
      give("Bouquet");
      act("water", 1.5);
      fx("water");
      toast("سقيتِ الأزهار وقطفتِ باقة!");
    } else toast("اسقي الأزهار مجددًا غدًا.");
  }
  hud();
  persist();
}
function recipes() {
  book(
    s.place === "dessert" || (s.place === "home" && close(find("oven"), pos)),
  );
}
function nextDay() {
  s.day++;
  s.daily = {};
  s.fridge.Milk++;
  toast("اليوم " + num(s.day) + " · وصلكِ الحليب");
}
function menu(key: string) {
  const [id, arg] = key.split(":");
  if (id === "use") {
    if (sitSpot) stand();
    else if (near) interact(near);
    return;
  }
  if (sitSpot) stand();
  if (
    editing &&
    ![
      "paint",
      "resell",
      "rotate",
      "finish",
      "style",
      "wallpaper",
      "floor",
    ].includes(id)
  )
    finishEdit();
  stop();
  if (id === "close") closeMenu();
  else if (id === "look" || id === "wear" || id === "styleShop")
    fitting(key, preview);
  else if (id === "work") workshop(+arg, true, act);
  else if (id === "shop") shop();
  else if (id === "bag") bag();
  else if (id === "profile") profile();
  else if (id === "journal") journal();
  else if (id === "recipes") recipes();
  else if (id === "gear") settings();
  else if (id === "help") help();
  else if (id === "furniture") furniture();
  else if (id === "claim") {
    const goal = milestones.find((m) => m[0] === arg);
    if (goal && goal[3]() && !s.achievements[arg]) {
      s.achievements[arg] = 1;
      earn(goal[2]);
      fx("unlock");
      profile();
      toast("إنجاز جديد · " + goal[1] + " · " + coins(goal[2]));
    }
  } else if (id === "quality") {
    s.quality = (s.quality + 1) % 3;
    quality();
    settings();
  } else if (id === "toggleTime") {
    s.speed = 1 - s.speed;
    closeMenu();
  } else if (id === "speed" || id === "hints") {
    if (id === "speed") s.speed = 1 - s.speed;
    else s.hints = !s.hints;
    settings();
  } else if (id === "reset") {
    resetCamera();
    closeMenu();
  } else if (id === "lock") {
    persist();
    remember("");
    location.reload();
  } else if (id === "save") {
    closeMenu();
    toast(persist() ? "حفظنا تقدّمك على هذا الجهاز" : problem);
  } else if (id === "map") map(area);
  else if (id === "go") go(find(arg));
  else if (id === "travel" || id === "unlock") {
    const k = arg as Place;
    if (s.unlocked[k]) travel(k);
    else if (id === "unlock" && spend(costs[k])) {
      s.unlocked[k] = true;
      travel(k);
      act("cheer", 1.4);
      fx("unlock");
      toast("افتتحتِ " + places[k] + "!");
    } else
      modal(
        places[k],
        "shop",
        "<p>" +
          (k === "cafe"
            ? "تلقّي الطلبات وحضّري المشروبات وطوّري آلة القهوة."
            : k === "dessert"
              ? "اخبزي الكعك وزيّنيه وبيعِيه لزوّارك."
              : k === "craft"
                ? "حوّلي أزهاركِ إلى هدايا للبيع"
                : k === "orchard"
                  ? "اقطفي ثلاث زهرات كل يوم"
                  : k === "studio"
                    ? "اصبغي فستانكِ وطرّزيه"
                    : "غرفة جديدة لتأثيثها بحرّية") +
          "</p>" +
          btn(
            "unlock:" + k,
            "افتتاح مقابل " + coins(costs[k]),
            s.money < costs[k],
          ) +
          btn("map", "العودة إلى الخريطة"),
      );
  } else if (id === "sleep") {
    nextDay();
    s.time = 480;
    closeMenu();
    canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 840 });
  } else if (id === "take" && s.fridge[arg]) {
    give(arg);
    s.fridge[arg]--;
    fx("pick");
    fridge();
  } else if (id === "sell" && s.bag[arg]) {
    give(arg, -1);
    earn(prices[arg]);
    fx("serve");
    reward("sell", "ربحتِ " + coins(prices[arg]));
    bag();
  } else if (id === "buy" && spend(stock[arg])) {
    give(arg);
    shop();
    fx("pick");
    toast("أضفنا إلى حقيبتكِ " + item(arg));
  } else if (id === "stove") {
    if (s.place !== "home") travel("home");
    go(find("oven"));
  } else if (id === "bakebook" && s.place === "dessert") book(true);
  else if (id === "garden") {
    if (s.place !== "garden") travel("garden");
    persist();
    gardenAction(key, act, yard);
  } else if (id === "cook") cook(key, act);
  else if (id === "biz" || id === "order")
    shopAction(key, act, rebuild, (id) => go(find(id)));
  else if (id === "dress") {
    dispose(sama.root);
    s.outfit = +arg;
    s.look.fabric = 0;
    s.look.cut = 0;
    sama = makeSama(colors[s.outfit], s.look);
    root.add(sama.root);
    attachTray(sama.root);
    act("cheer");
    closeMenu();
  } else if (id === "home")
    modal(
      "التزيين",
      "home",
      "<p>اسحبي القطعة إلى مكان فارغ. المسِيها لتدويرها، أو اختاري ألوانًا جديدة للغرفة.</p>" +
        btn("edit", "ترتيب البيت") +
        btn("furniture", "شراء أثاث") +
        btn("garden:menu", "توسعة الحديقة وتزيينها") +
        (s.place === "dessert" || s.place === "cafe"
          ? btn("biz:manage", "تزيين المتجر")
          : ""),
    );
  else if (id === "edit") {
    if (!domestic()) travel("home");
    closeMenu();
    editing = true;
    selected = "";
    cam.angle = 0;
    editBar();
  } else if (id === "finish") finishEdit();
  else if (id === "paint" && selected) {
    const k = s.place + selected;
    s.paints[k] = ((s.paints[k] || 0) + 1) % 4;
    rebuild();
    fx("place");
  } else if (id === "resell" && selected && contents()[selected]) {
    s.money += Math.floor(furnishings[selected] / 2);
    delete contents()[selected];
    delete s.paints[s.place + selected];
    selected = drag = "";
    rebuild();
    fx("serve");
    editBar();
  } else if (id === "rotate" && selected) {
    const [x, z, r] = contents()[selected];
    if (!place(selected, x, z, (r + 1) % 4))
      toast("انقلي القطعة إلى مكان أوسع أولًا.");
    else fx("place");
  } else if (id === "style" || id === "wallpaper" || id === "floor") {
    s[id] = (s[id] + 1) % 3;
    fx("place");
    rebuild();
    reward("decor", "جدّدتِ ديكور الغرفة");
  } else if (id === "furn" && !contents()[arg] && s.money >= furnishings[arg]) {
    if (!domestic()) travel("home");
    closeMenu();
    for (let z = 2.87; z > -3.4 && !contents()[arg]; z -= 0.5)
      for (let x = 4.51; x > -4.8; x -= 0.5)
        if (place(arg, x, z, 0)) {
          spend(furnishings[arg]);
          fx("place");
          toast("وصلت القطعة إلى بيتكِ");
          break;
        }
    if (!contents()[arg]) toast("أعيدي ترتيب الأثاث لتوفير مساحة.");
  }
  hud();
  persist();
}
const outline = new T.LineLoop(
  new T.BufferGeometry().setFromPoints(
    [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  ),
  new T.LineBasicMaterial({
    color: "#fff9b0",
    depthTest: false,
    transparent: true,
  }),
);
outline.renderOrder = 9;
scene.add(outline);
function editBar() {
  $("dock").hidden = $("keys").hidden = true;
  $("edit").hidden = false;
  $("ui").classList.add("editing");
  $("edit").innerHTML =
    btn("rotate", "تدوير", !selected) +
    (selected
      ? btn("paint", "طلاء") +
        btn("resell", "بيع · " + coins(Math.floor(furnishings[selected] / 2)))
      : "") +
    btn("style", "ألوان") +
    btn("wallpaper", "الجدران") +
    btn("floor", "الأرضية") +
    btn("finish", "تمّ");
}
function finishEdit() {
  editing = false;
  $("ui").classList.remove("editing");
  drag = selected = "";
  $("edit").hidden = true;
  $("dock").hidden = false;
  hud();
}
function place(id: string, x: number, z: number, r: number) {
  const [, w, d] = movable[id],
    a = r % 2 ? d : w,
    b = r % 2 ? w : d;
  if (
    Math.abs(x) + a / 2 > 5.46 ||
    Math.abs(z) + b / 2 > 3.89 ||
    (Math.abs(x) < 1.05 + a / 2 && z + b / 2 > 1.92)
  )
    return false;
  if (
    area.walls.some(
      (o) =>
        o.id !== id &&
        Math.abs(x - o.x) < (a + o.w) / 2 + 0.01 &&
        Math.abs(z - o.z) < (b + o.d) / 2 + 0.01,
    )
  )
    return false;
  if (Math.abs(pos.x - x) < a / 2 + 0.33 && Math.abs(pos.z - z) < b / 2 + 0.33)
    return false;
  const o = find(id);
  contents()[id] = [x, z, r];
  if (!o) rebuild();
  else {
    Object.assign(o, {
      x,
      z,
      w: id === "rug" ? 0 : a,
      d: id === "rug" ? 0 : b,
    });
    o.node.position.set(x, 0, z);
    o.node.rotation.y = (r * Math.PI) / 2;
    if (!s.done.decor) reward("decor", "رتّبتِ الغرفة");
  }
  return true;
}
function stand() {
  if (sitSpot) fx("stand");
  sitSpot = undefined;
  action = "";
  face = undefined;
}
// Some touch browsers suppress the compatibility click just after a drag.
let editTap = 0;
$("edit").addEventListener(
  "touchend",
  (e) => {
    if (e.cancelable) e.preventDefault();
  },
  { passive: false },
);
$("edit").addEventListener("pointerup", (e) => {
  if (e.pointerType !== "touch") return;
  const target = (e.target as Element).closest<HTMLButtonElement>("button");
  if (
    !target ||
    target.disabled ||
    !target.matches(":enabled") ||
    !target.contains(document.elementFromPoint(e.clientX, e.clientY))
  )
    return;
  editTap = performance.now();
  const action = target.dataset.do!;
  if (action === "finish")
    setTimeout(() => {
      if (editing) menu(action);
    }, 85);
  else menu(action);
});
$("ui").addEventListener("click", (e) => {
  if ($("edit").contains(e.target as Node) && performance.now() - editTap < 450)
    return;
  const el = e.target as HTMLElement,
    key = el.closest<HTMLElement>("[data-do]")?.dataset.do;
  if (key) {
    fx("click");
    menu(key);
  } else if (el === $("modal")) closeMenu();
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (e.target instanceof HTMLInputElement) return;
  if (k === "escape") {
    if (open()) closeMenu();
    else if (editing) finishEdit();
    else stand();
    return;
  }
  if (open() || e.ctrlKey || e.metaKey) return;
  if (!e.repeat && k === "f" && !editing) menu("use");
  if (!e.repeat && k === "i") menu("bag");
  if (!e.repeat && k === "r" && editing && selected) menu("rotate");
  if (k.startsWith("arrow")) e.preventDefault();
  keys.add(k);
  if (["a", "s", "d", "w"].includes(k) || k.startsWith("arrow")) {
    stand();
    walk.cancel();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("pagehide", persist);
document.addEventListener("visibilitychange", persist);
const ray = new T.Raycaster(),
  floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
function cast(e: PointerEvent) {
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    camera,
  );
  return ray.ray.intersectPlane(floor, new T.Vector3());
}
function pick() {
  const list = area.things.filter(
    (o) => o.node.visible && (!editing || contents()[o.id]),
  );
  const nodes = list.map((o) => o.node);
  if (
    s.inside &&
    !["orchard", "dessert", "cafe"].includes(s.place) &&
    !editing &&
    room.walls[2].visible
  )
    nodes.push(room.walls[2].getObjectByName("front-door")!);
  const hit = ray
    .intersectObjects(nodes, true)
    .find(
      (h) =>
        !(h.object as T.Mesh).material ||
        !((h.object as T.Mesh).material as T.Material).transparent,
    );
  if (!hit) return;
  let node: T.Object3D | null = hit.object;
  while (node) {
    if (node.name === "front-door") return find("exit");
    const o = list.find((o) => o.node === node);
    if (o) return o;
    node = node.parent;
  }
}
const fingers = new Map<number, PointerEvent>();
const span = () => {
  const [a, b] = [...fingers.values()];
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
};
const pad = $("stick"),
  knob = pad.firstElementChild as HTMLElement;
let finger = -1;
function steer(e: PointerEvent) {
  if (e.pointerId !== finger) return;
  const r = pad.getBoundingClientRect();
  stick
    .set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    .divideScalar(r.width * 0.34)
    .clampLength(0, 1);
  knob.style.transform =
    "translate(" + stick.x * 27 + "px," + stick.y * 27 + "px)";
  if (stick.length() < 0.1) stick.set(0, 0);
}
function release() {
  finger = -1;
  knob.style.transform = "";
  stick.set(0, 0);
}
pad.onpointerdown = (e) => {
  if (finger >= 0) return;
  stand();
  walk.cancel();
  finger = e.pointerId;
  pad.setPointerCapture(finger);
  steer(e);
};
pad.onpointermove = steer;
pad.onlostpointercapture = release;
window.addEventListener("blur", release);
$("ui").oninput = (e) => {
  const el = e.target as HTMLInputElement,
    k = el.id;
  if (k === "music" || k === "effects") {
    s[k] = +el.value / 100;
    $(k + "-value").textContent = num(el.value) + "٪";
    setVolume();
    persist();
  }
};
$("ui").onchange = (e) => {
  if ((e.target as HTMLElement).id === "effects") fx("reward");
};
let down = false,
  moved = false,
  lastX = 0,
  lastY = 0,
  dx = 0,
  dz = 0;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, e);
  if (fingers.size > 1) {
    moved = true;
    drag = "";
    return;
  }
  down = true;
  moved = false;
  lastX = e.clientX;
  lastY = e.clientY;
  if (editing) {
    const p = cast(e),
      o = pick();
    if (o && contents()[o.id] && p) {
      selected = drag = o.id;
      dx = o.x - p.x;
      dz = o.z - p.z;
      editBar();
    }
  }
};
let lastHover = 0;
const label = document.createElement("div");
label.id = "hover";
label.hidden = true;
$("ui").append(label);
canvas.onpointerleave = () => {
  label.hidden = true;
};
canvas.onpointermove = (e) => {
  if (fingers.has(e.pointerId)) {
    if (fingers.size >= 2) {
      const prev = span();
      fingers.set(e.pointerId, e);
      cam.zoom = T.MathUtils.clamp(
        (cam.zoom * prev) / Math.max(1, span()),
        3.6,
        12.8,
      );
      return;
    }
    fingers.set(e.pointerId, e);
  }
  if (!down) {
    if (e.timeStamp - lastHover < 48) return;
    lastHover = e.timeStamp;
    label.hidden = true;
    cast(e);
    const item = pick();
    canvas.style.cursor = item ? "pointer" : "grab";
    if (item && e.pointerType === "mouse") {
      label.hidden = false;
      label.textContent = item.name;
      label.style.left =
        Math.min(innerWidth - label.offsetWidth - 8, e.clientX + 15) + "px";
      label.style.top = Math.max(7, e.clientY - 39) + "px";
    }
    return;
  }
  const u = e.clientX - lastX,
    v = e.clientY - lastY;
  if (!moved && Math.hypot(u, v) < 4) return;
  moved = true;
  lastX = e.clientX;
  lastY = e.clientY;
  if (drag) {
    const p = cast(e);
    if (p)
      place(
        drag,
        Math.round((p.x + dx) * 10) / 10,
        Math.round((p.z + dz) * 10) / 10,
        contents()[drag][2],
      );
    return;
  }
  cam.angle -= u * 0.006;
  cam.elevation += v * 0.004;
};
canvas.onpointerup = (e) => {
  if (!fingers.delete(e.pointerId)) return;
  if (fingers.size) {
    const p = [...fingers.values()][0];
    lastX = p.clientX;
    lastY = p.clientY;
    return;
  }
  if (drag && moved) fx("place");
  down = false;
  drag = "";
  label.hidden = true;
  persist();
  if (moved || editing) return;
  stand();
  const p = cast(e),
    o = pick();
  if (o) go(o);
  else if (p) {
    const points = route(area, s.inside, pos, p);
    if (points) {
      walk.cancel();
      walk.path = points;
    }
  }
};
canvas.onpointercancel = () => {
  fingers.clear();
  down = false;
  drag = "";
};
canvas.onwheel = (e) => {
  cam.zoom += T.MathUtils.clamp(e.deltaY, -180, 180) * 0.009;
};
let stride = 0;
let last = 0,
  lastSaved = 0;
function tick(ms: number) {
  const dt = Math.min(0.1, Math.max(0.001, (ms - last) * 0.001));
  last = ms;
  now += dt;
  if (now > until) action = "";
  if (open() || walk.velocity.lengthSq() > 0.001) label.hidden = true;
  const speed =
    open() || editing || sitSpot
      ? 0
      : walk.update(dt, root, area, s.inside, cam.yaw, interact);
  if (speed > 0.1) {
    stride += speed * dt;
    if (stride > 0.827) {
      fx(speed > 3 ? "run" : "walk");
      stride = 0;
    }
    face = undefined;
    action = "";
  }
  if (face !== undefined) turn(root, face, dt);
  const offset =
    sitSpot && original ? sitSpot.clone().sub(original) : new T.Vector3();
  sama.root.position.lerp(
    offset.applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y),
    1 - Math.exp(-8 * dt),
  );
  sama.animate(now, dt, speed, action, hasTray() && !beforeFit);
  area.tick(now);
  updateOrders();
  if (s.place === "home") {
    const door = find("fridge").node.getObjectByName("hinge")!;
    const isOpen =
      $("modal").firstElementChild?.getAttribute("aria-label") === "الثلاجة";
    door.rotation.y = T.MathUtils.damp(
      door.rotation.y,
      isOpen ? 1.37 : 0,
      9,
      dt,
    );
  }
  if (!open() && !editing) {
    const m = Math.floor(s.time);
    s.time += dt * s.speed * 1.5;
    if (s.time >= 1440) {
      s.time = 0;
      nextDay();
      hud();
    }
    if (Math.floor(s.time) !== m) clock();
  }
  if (ms - lastSaved > 1000) {
    lastSaved = ms;
    persist();
    refreshPlots(yard);
  }
  near = area.things
    .filter((o) => close(o, pos))
    .sort((a, b) => dist(pos.x, pos.z, a) - dist(pos.x, pos.z, b))[0];
  prompt(open() || editing ? "" : sitSpot ? "انهضي" : near?.name || "");
  cam.update(dt, pos, area, s.inside ? room.walls : [], editing, !!beforeFit);
  if (beforeFit && !document.querySelector(".fitting")) {
    Object.assign(cam, beforeFit);
    beforeFit = undefined;
    model(s.look);
  }
  const [x, z] = contents().night ?? [0, 0];
  lighting(s.time, s.inside, domestic() && !!contents().night && s.lamp, x, z);
  (scene.fog as T.FogExp2).density = editing ? 0.005 : 0.022;
  outline.visible = editing && !!selected;
  if (outline.visible) {
    const [x, z, r] = contents()[selected],
      [, w, d] = movable[selected];
    outline.position.set(x, 0.07, z);
    outline.rotation.y = (r * Math.PI) / 2;
    outline.scale.set(w / 2 + 0.06, 1, d / 2 + 0.06);
  }
  draw();
  requestAnimationFrame(tick);
}
hud();
refreshPlots(yard);
cam.update(2, pos, area, s.inside ? room.walls : [], false);
tick(0);
$("loading").remove();
