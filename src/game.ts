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
import {kitten,snowfall} from "./winter";
import { newYear } from "./newYear";
import { makeRoutine } from "./routine";
import { letter } from "./daily";
import { chooser, currentDesign, purchase, type Draft } from "./design";
import { rewards } from "./menus";
import "./life.css";
import "./refresh.css";
import { pasture, care, farmPanel } from "./farm";
import { localMenu, music } from "./places";
import { foodPanel, purchaseMeal, prepareMeal, stove, period } from "./meals";
import { initTracking, activity, finishTracking } from "./backend/monitor";
let draft: Draft | undefined;
import { problem, milestones } from "./state";
import {
  shop,
  fridge,
  bag,
  furniture,
  profile,
  requirement,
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
  const chosen = draft;
  const option = (k: "floor" | "wallpaper" | "style" | "wallTone") =>
    chosen?.kind === k ? chosen.index : s[k];
  const layoutView =
    chosen?.kind === "furn"
      ? { ...contents(), [chosen.id]: chosen.position }
      : contents();
  return s.place === "cafe" || s.place === "dessert"
    ? shopScene(s.place)
    : home(
        domestic()
          ? layoutView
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
        domestic() ? option("style") : s.place === "orchard" ? 1 : 2,
        option("wallpaper"),
        option("floor"),
        s.place,
        chosen?.kind === "paint"
          ? { ...s.paints, [s.place + selected]: chosen.index }
          : s.paints,
        option("wallTone"),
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
pasture(yard);
const cat=kitten(scene),snow=snowfall(yard.root);
let lap=false;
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
// Older saves can place Sama outside a remodelled room or inside new scenery.
function recoverPosition() {
  if (free(area, s.inside, pos.x, pos.z)) return;
  for (const z of s.inside ? [2.38, 3.36, 1.9, 0, -1] : [4.8, 2.12, 8]) {
    for (const x of [0, 1, -1, 2, -2, 3, -3]) {
      if (free(area, s.inside, x, z)) {
        pos.set(x, 0, z);
        return;
      }
    }
  }
}
pos.set(s.x, 0, s.z);
recoverPosition();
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
  sama = makeSama(colors[look.dress ?? s.outfit], look);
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
  if (place === "annex" && !s.done.studioSetup) {
    if (!Object.keys(s.annex).length) {
      s.annex.table = [-3, -1, 0];
      s.annex.fern = [-4, -3, 0];
    }
    s.done.studioSetup = 1;
  }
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
  recoverPosition();
  root.rotation.y = inside ? Math.PI : 0;
  face = undefined;
  near = undefined;
  action = "";
  resetCamera();
  cam.update(2, pos, area, inside ? room.walls : [], false);
  canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 495 });
}
function go(o: Thing) {
  if (!o) {
    toast("هذا الغرض غير موجود في الغرفة");
    return;
  }
  if (s.place === "cafe" && o.id === "machine") o = find("barista");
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
  performInteraction(o);
  activity("visit:" + o.id);
}
function performInteraction(o: Thing) {
  stop();
  face = Math.atan2(o.x - pos.x, o.z - pos.z);
  const id = o.id;
  act("reach", 0.68);
  if (id === "door" || id === "exit") {
    travel(s.inside ? "garden" : "home");
  } else if (s.place === "cafe" || s.place === "dessert") {
    if (id === "machine" && s.place === "cafe") return go(find("barista"));
    if (id === "barista") face = 0;
    shopAction(
      "visit:" + (id === "barista" ? "machine" : id),
      act,
      rebuild,
      (id) => go(find(id)),
    );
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
        "display:" +
          (s.place === "studio"
            ? ["fabric", "pattern", "cut"]
            : ["hair", "cut", "hat"])[i],
        preview,
      );
  } else if (id === "rug") menu("edit");
  else if (id === "mail") {
    const first = !s.done.mail;
    const msg = letter();
    if (first) {
      give("Berry seed", 3);
      give("Tulip bulb", 2);
      reward("mail", "هدية من جدّتكِ");
    }
    modal(
      "رسالة من " + msg.from,
      "journal",
      '<section class="letter"><strong>عزيزتي سما،</strong><p>' +
        msg.body +
        "</p><b>🎁 " +
        msg.gift +
        "</b></section>" +
        btn("close", "احتفظي بالرسالة"),
    );
  } else if (["hen", "lamb", "spring"].includes(id)) farmPanel(id);
  else if (id === "piano") music("piano");
  else if (id === "pond") {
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
  } else if (id === "table") {
    if (s.place === "home") go(find("fridge"));
    else localMenu();
  } else if (id === "oven") stove();
  else if (id === "sink") {
    if (s.dirty) {
      s.dirty = 0;
      record("wash");
      s.xp += 1;
      act("water", 1.4);
      fx("water");
      routine.say("صاروا يلمعوا!");
    } else routine.say("الحوض نظيف");
  } else if (id === "closet") {
    fx("door");
    fitting("closet:dress", preview);
  } else if (id === "night") {
    s.lamp = !s.lamp;
    toast(s.lamp ? "أضأتِ المصباح" : "أطفأتِ المصباح");
  } else if (id === "bed")
    modal(
      "نوم هنيء",
      "moon",
      "<p>النوم حتى الثامنة صباحاً · تحتاجين شبع 25 على الأقل. ينقص الشبع 8 أثناء النوم.</p>" +
        btn("sleep", "نامي حتى الصباح") +
        btn("close", "ابقَي مستيقظة"),
    );
  else if (id === "sofa" || id.startsWith("seat")) {
    lap=id==="sofa"; original = pos.clone();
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
  } else if (id === "shelf") localMenu();
  else if (id === "clock")
    modal(
      "ساعة البندول",
      "sun",
      row("موعد النوم", "11:00 م") + btn("sleep", "الاستعداد للنوم"),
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
  if (s.place === "dessert") book(true);
  else localMenu();
}
function cancelPreview() {
  if (draft) {
    if (draft.kind === "furn") finishEdit();
    draft = undefined;
    rebuild();
  }
}
function menu(key: string) {
  const kind =
    key === "apply" && draft
      ? "apply:" + draft.kind + (draft.kind === "furn" ? ":" + draft.id : "")
      : key === "sellConfirm"
        ? "resell:" + selected
        : key;
  performMenu(key);
  activity(kind, /^(cook:(mix|add:|recipe:)|order:|meal:)/.test(key));
}
function performMenu(key: string) {
  if (routine.busy) {
    routine.command(key);
    return;
  }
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
      "sample",
      "apply",
      "close",
      "wallTone",
      "sellConfirm",
      "paint",
      "store",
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
  if (id === "close") {
    cancelPreview();
    closeMenu();
  } else if (id === "rewards") rewards();
  else if (id === "local") localMenu();
  else if (id === "farmTrip") {
    travel("garden");
    localMenu();
  } else if (id === "farm") care(key, act);
  else if (id === "piano" || id === "note") music(key);
  else if (id === "rare") {
    const price = ({ soil: 2, bucket: 3, tips: 5 } as Record<string, number>)[
      arg
    ];
    if (price && !s.garden[arg] && s.crystals >= price) {
      s.crystals -= price;
      s.garden[arg] = 1;
      fx("unlock");
      rewards();
    }
  } else if (id === "fridge") fridge();
  else if (id === "pantry") foodPanel(true, +arg);
  else if (id === "foodBuy") purchaseMeal(arg);
  else if (id === "serveMeal") routine.meal(arg);
  else if (id === "prepare" && prepareMeal(+arg)) {
    act("cook", 2);
    closeMenu();
  } else if (id === "ingredients") shop(1);
  else if (id === "sellFood" && s.bag[arg] && prices[arg])
    modal(
      "بيع " + item(arg),
      "bag",
      btn("sell:" + arg, "تأكيد البيع · " + coins(prices[arg])) +
        btn("bag", "رجوع"),
    );
  else if (
    id === "look" ||
    id === "wear" ||
    id === "styleShop" ||
    id === "catalog" ||
    id === "collection"
  )
    fitting(key, preview);
  else if (id === "work") workshop(+arg, true, act);
  else if (id === "shop") shop(+arg || 0);
  else if (id === "bag") bag(+arg || 0);
  else if (id === "profile") profile();
  else if (id === "recipes") recipes();
  else if (id === "gear") settings();
  else if (id === "help") help();
  else if (id === "furniture") furniture(+arg || 0);
  else if (id === "claim") {
    const goal = milestones.find((m) => m[0] === arg);
    if (goal && goal[3]() && !s.achievements[arg]) {
      s.achievements[arg] = 1;
      earn(goal[2]);
      fx("unlock");
      profile();
      toast("إنجاز جديد · " + goal[1] + " · " + coins(goal[2]));
    }
  } else if (id === "hints") {
    s.hints = !s.hints;
    settings();
  } else if (id === "reset") {
    resetCamera();
    closeMenu();
  } else if (id === "lock") {
    persist();
    finishTracking();
    remember("");
    location.reload();
  } else if (id === "map") map(area);
  else if(id==="kitty"&&s.place==="home"){closeMenu();stand();stop();cat.play(now);routine.say("🧶 المسِي الأرض لرمي الكرة لمشمشة 3 مرات!");act("pick",1);fx("pick")}
  else if (id === "go") go(find(arg));
  else if (id === "travel" || id === "unlock") {
    const k = arg as Place;
    if (s.unlocked[k]) travel(k);
    else if (requirement(k))
      modal(
        places[k],
        "map",
        "<p>🔒 " + requirement(k) + "</p>" + btn("map", "العودة للخريطة"),
      );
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
                    : "تذكّري لحن البيانو يومياً واكسبي جوهرة كل ثلاثة تدريبات") +
          "</p>" +
          btn(
            "unlock:" + k,
            "افتتاح مقابل " + coins(costs[k]),
            s.money < costs[k],
          ) +
          btn("map", "العودة إلى الخريطة"),
      );
  } else if (id === "sleep") {
    closeMenu();
    routine.sleep();
  } else if (id === "take" && s.fridge[arg]) {
    give(arg);
    s.fridge[arg]--;
    fx("pick");
    shop(1);
  } else if (id === "sell" && s.bag[arg] && prices[arg]) {
    give(arg, -1);
    earn(prices[arg]);
    fx("serve");
    reward("sell", "ربحتِ " + coins(prices[arg]));
    bag();
  } else if (id === "buy" && spend(stock[arg])) {
    give(arg);
    shop(arg.includes(" ") ? 0 : 1);
    fx("pick");
    toast("أضفنا إلى حقيبتكِ " + item(arg));
  } else if (id === "stove") {
    if (s.place === "dessert") book(true);
    else map(area);
  } else if (id === "bakebook" && s.place === "dessert") book(true);
  else if (id === "garden") {
    if (s.place !== "garden") travel("garden");
    persist();
    gardenAction(key, act, yard);
  } else if (id === "cook") cook(key, act);
  else if (id === "biz" || id === "order")
    shopAction(key, act, rebuild, (id) => go(find(id)));
  else if (id === "dress") {
    s.outfit = +arg;
    s.look.fabric = 0;
    s.look.cut = 0;
    model(s.look);
    act("cheer");
    closeMenu();
  } else if (id === "home") {
    if (domestic()) localMenu(true);
    else if (s.place === "garden") gardenAction("garden:menu", act, yard);
    else if (s.place === "cafe" || s.place === "dessert")
      shopAction("biz:manage", act, rebuild, (id) => go(find(id)));
  } else if (id === "select" && contents()[arg]) {
    closeMenu();
    editing = true;
    selected = arg;
    cam.angle = 0;
    editBar();
  } else if (id === "edit") {
    if (!domestic()) travel("home");
    closeMenu();
    editing = true;
    selected = "";
    cam.angle = 0;
    editBar();
  } else if (id === "finish") finishEdit();
  else if (
    ["style", "wallpaper", "floor", "wallTone", "paint", "sample"].includes(id)
  ) {
    const kind = (id === "sample" ? arg : id) as Parameters<typeof chooser>[0];
    if (kind === "wallTone" || kind === "wallpaper") cam.angle = 0;
    draft = chooser(
      kind,
      id === "sample"
        ? Number(key.split(":")[2])
        : currentDesign(kind, selected),
    );
    if (id === "sample") rebuild();
  } else if (id === "apply" && draft) {
    const d = draft;
    draft = undefined;
    if (d.kind === "furn") {
      const slot = s.place + d.id;
      if (!s.storage[slot] && !spend(furnishings[d.id])) {
        toast("الرصيد غير كافٍ");
        finishEdit();
        closeMenu();
        rebuild();
        return;
      }
      delete s.storage[slot];
      contents()[d.id] = d.position;
      editing = true;
      selected = d.id;
      editBar();
      toast("وصلت القطعة إلى بيتكِ");
    } else {
      if (d.kind === "paint") s.paints[s.place + selected] = d.index;
      else s[d.kind] = d.index;
      s.daily.decorate = 1;
      reward("decor", "جدّدتِ ديكور الغرفة");
    }
    closeMenu();
    rebuild();
    fx("place");
  } else if (id === "store" && selected && contents()[selected]) {
    s.storage[s.place + selected] = 1;
    delete contents()[selected];
    selected = drag = "";
    rebuild();
    editBar();
    toast("📦 في ممتلكاتي");
  } else if (id === "resell" && selected) {
    modal(
      "بيع " + movable[selected][0],
      "home",
      btn(
        "sellConfirm",
        "تأكيد البيع · " + coins(Math.floor(furnishings[selected] / 2)),
      ) + btn("close", "إلغاء"),
    );
  } else if (id === "sellConfirm" && selected && contents()[selected]) {
    closeMenu();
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
  } else if (
    id === "furn" &&
    !contents()[arg] &&
    (s.storage[s.place + arg] || s.money >= furnishings[arg])
  ) {
    if (!domestic()) travel("home");
    for (let z = area.expanded ? 5.6 : 2.87; z > -3.4 && !draft; z -= 0.5)
      for (let x = area.expanded ? 6.85 : 4.51; x > -4.8; x -= 0.5)
        if (place(arg, x, z, 0, true)) {
          draft = purchase(arg, [x, z, 0]);
          editing = true;
          selected = "";
          cam.angle = 0;
          rebuild();
          break;
        }
    if (!draft) toast("أعيدي ترتيب الأثاث لتوفير مساحة.");
  }
  hud();
  persist();
}
const tools = document.createElement("div");
tools.id = "furnTools";
tools.hidden = true;
tools.innerHTML = btn("rotate", "↻ تدوير") + btn("store", "📦 تخزين");
$("ui").append(tools);
const projected = new T.Vector3();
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
    (selected
      ? btn("paint", "🖌️ طلاء") +
        btn("resell", "بيع · " + coins(Math.floor(furnishings[selected] / 2)))
      : "") +
    btn("style", "🧵 الأقمشة") +
    btn("wallTone", "🎨 لون الحائط") +
    btn("wallpaper", "🌼 الجدران") +
    btn("floor", "🪵 الأرضية") +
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
function place(id: string, x: number, z: number, r: number, test = false) {
  const [, w, d] = movable[id],
    a = r % 2 ? d : w,
    b = r % 2 ? w : d;
  if (
    Math.abs(x) + a / 2 > (area.expanded ? 7.96 : 5.46) ||
    z - b / 2 < -3.89 ||
    z + b / 2 > (area.expanded ? 6.89 : 3.89) ||
    (Math.abs(x) < 1.05 + a / 2 && z + b / 2 > (area.expanded ? 5 : 1.92))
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
  if (test) return true;
  s.daily.decorate = 1;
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
for (const bar of [$("edit"), tools]) {
  bar.addEventListener(
    "touchend",
    (e) => {
      if (e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  bar.addEventListener("pointerup", (e) => {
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
}
$("ui").addEventListener("click", (e) => {
  if (
    ($("edit").contains(e.target as Node) ||
      tools.contains(e.target as Node)) &&
    performance.now() - editTap < 450
  )
    return;
  const el = e.target as HTMLElement,
    key = el.closest<HTMLElement>("[data-do]")?.dataset.do;
  if (key) {
    if (!key.startsWith("note:")) fx("click");
    menu(key);
  } else if (el === $("modal")) menu("close");
});
window.addEventListener("keydown", (e) => {
  if (routine.busy) return;
  const k = e.key.toLowerCase();
  if (e.target instanceof HTMLInputElement) return;
  if (k === "escape") {
    if (open()) menu("close");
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
  if (finger >= 0 || routine.busy) return;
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
  if (routine.busy) return;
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
  if (drag && moved) {
    fx("place");
    activity("move:" + drag);
  }
  down = false;
  drag = "";
  label.hidden = true;
  persist();
  if (moved || editing) return;
  stand();
  const p = cast(e),
    o = pick();
  if(cat.cat.visible&&ray.intersectObject(cat.cat,true).length) menu("kitty");
  else if (o) go(o);
  else if (p) {
    if(s.place==="home" && cat.toss(area,p,now)){act("pick");fx("place");return}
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
const routine = makeRoutine(
  root,
  walk,
  cam,
  () => area,
  (sleep) => {
    cancelPreview();
    closeMenu();
    finishEdit();
    release();
    stand();
    stop();
    fingers.clear();
    down = false;
    if (beforeFit) {
      beforeFit = undefined;
      model(s.look);
    }
    if (sleep) {
      if (!(domestic() && find("bed")))
        travel(s.items.bed || !s.annex.bed ? "home" : "annex");
    } else if (s.place !== "home") travel("home");
  },
  () => {
    resetCamera();
    stop();
    act("cheer", 0.94);
  },
  persist,
);
const holiday = newYear(() => !routine.busy && !sitSpot && !editing && !open() && !document.getElementById("whatsNew"), (line, party) => {
  routine.say(line);
  if (party) { act("cheer",4); fx("reward"); }
});
let stride = 0;
let last = 0,
  lastSaved = 0;
function tick(ms: number) {
  const dt = Math.min(0.1, Math.max(0.001, (ms - last) * 0.001));
  last = ms;
  now += dt;
  holiday();
  const slot = period();
  if (!document.getElementById("whatsNew")) routine.time(dt);
  if (
    slot !== period() &&
    $("modal").firstElementChild?.getAttribute("aria-label") === "طعام سما"
  )
    fridge();
  if (now > until) action = "";
  if (open() || walk.velocity.lengthSq() > 0.001) label.hidden = true;
  const speed =
    open() || editing || sitSpot || (routine.busy && !routine.walking())
      ? 0
      : walk.update(
          dt,
          root,
          area,
          s.inside,
          cam.yaw,
          interact,routine.sprint,
        );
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
  if (!routine.busy || routine.walking())
    sama.root.position.lerp(
      offset.applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y),
      1 - Math.exp(-8 * dt),
    );
  const pose = routine.update(dt, sama.root);
  sama.animate(
    now,
    dt,
    speed,
    pose || (routine.hungry && !speed ? "hungry" : action),
    routine.holding || (hasTray() && !beforeFit),
  );
  if (domestic() && find("closet"))
    for (const d of [-1, 1]) {
      const hinge = find("closet").node.getObjectByName("closet" + d)!;
      hinge.rotation.y = T.MathUtils.damp(
        hinge.rotation.y,
        beforeFit ? d * 1.45 : 0,
        6,
        dt,
      );
    }
  if(s.place==="home"&&!editing&&!beforeFit){
    const mode=cat.update(area,now,dt,root,sitSpot,lap,face);
    if(mode==="caught"&&!routine.busy){
      const catches=s.daily.yarn=(s.daily.yarn||0)+1;
      fx("pick");
      if(catches===3){give("Wool");hud();routine.say("شطورة يا مشمشة! 🧶 صوف للحقيبة");fx("reward")}
      else routine.say(catches<3?"مسكتها! "+catches+" / 3":"مياو! 🐾");
    }
    if($("ui").dataset.cat!==mode)$("ui").dataset.cat=mode;
  }else {cat.hide();delete $("ui").dataset.cat}
  if(s.place==="garden"){
    snow(dt,now);
    const brightness=T.MathUtils.smoothstep(s.time,1020,1110);
    for(const d of [-1,1]){
      const {lit,glow}=find("door").node.userData["lantern"+d];
      lit.visible=brightness>.3;glow.intensity=brightness*3;
    }
  }
  area.tick(now);
  updateOrders();
  if (s.place === "home") {
    room.walls[0].userData.lights?.(s.time);
    const sink = find("sink").node;
    for (let i = 0; i < 5; i++)
      sink.getObjectByName("dirty" + i)!.visible = i < s.dirty;
    const door = find("fridge").node.getObjectByName("hinge")!;
    const isOpen = routine.grabbing ||
      $("modal").firstElementChild?.getAttribute("aria-label") === "طعام سما";
    door.rotation.y = T.MathUtils.damp(
      door.rotation.y,
      isOpen ? 1.37 : 0,
      9,
      dt,
    );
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
  cam.update(
    dt,
    sitSpot ?? routine.focus,
    area,
    s.inside ? room.walls : [],
    editing,
    !!beforeFit,
    draft?.kind === "wallTone" || draft?.kind === "wallpaper",
  );
  if (beforeFit && !document.querySelector(".fitting")) {
    Object.assign(cam, beforeFit);
    beforeFit = undefined;
    model(s.look);
  }
  const [x, z] = contents().night ?? [0, 0];
  lighting(s.time, s.inside, domestic() && !!contents().night && s.lamp, x, z);
  (scene.fog as T.FogExp2).density = editing ? 0.005 : 0.022;
  outline.visible = editing && !!selected;
  tools.hidden = !outline.visible || open();
  if (outline.visible) {
    const [x, z, r] = contents()[selected],
      [, w, d] = movable[selected];
    projected.set(x, 1.6, z).project(camera);
    tools.style.left =
      Math.min(
        innerWidth - 85,
        Math.max(85, ((projected.x + 1) * innerWidth) / 2),
      ) + "px";
    tools.style.top =
      Math.max(85, ((1 - projected.y) * innerHeight) / 2) + "px";
    outline.position.set(x, 0.07, z);
    outline.rotation.y = (r * Math.PI) / 2;
    outline.scale.set(w / 2 + 0.06, 1, d / 2 + 0.06);
  }
  routine.markers(sitSpot);
  draw();
  requestAnimationFrame(tick);
}
hud();
refreshPlots(yard);
cam.update(2, pos, area, s.inside ? room.walls : [], false);
tick(0);
$("loading").remove();
initTracking();
try {
  const key = "mlw-update-farm-v1";
  const stamp = localStorage.getItem(key);
  if (!stamp) localStorage.setItem(key, String(Date.now()));
  if (!stamp || Date.now() - Number(stamp) < 259200000) {
    const msg = document.createElement("dialog");
    msg.id = "whatsNew";
    msg.innerHTML =
      '<div>ℹ️</div><h2>تم إضافة التعديلات والتحسينات على اللعبة.</h2><p>اللعبة ما زالت بمرحلة التطوير والتحسين. ستتحسن مع مرور الوقت.</p><button class="action">إغلاق</button>';
    document.body.append(msg);
    msg.onclose = () => msg.remove();
    msg.querySelector("button")!.onclick = () => msg.close();
    msg.showModal();
  }
} catch {
  console.warn("تعذّر حفظ وقت التحديث");
}
