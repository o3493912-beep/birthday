import {bond,befriend} from "./neighbors";
import {signature as bonusArt,challenge} from "./signature";
import { s, give, earn, spend, prices } from "./state";
import { num, item, coins } from "./arabic";
import { modal, row, button as btn, toast, closeMenu } from "./ui";
import { fx } from "./audio";
import { guestName, interior, cup, cake } from "./vendorInterior";
import { dishArt } from "./kitchen";
import "./shops.css";

import { group, bake, rod, gold, Obj } from "./art";
import { type Area } from "./world";
import { bindDrag } from "./kitchen";
import { open } from "./ui";
const drinks = [
  {
    name: "لاتيه",
    request:
      "أحب القهوة الدافئة مع الكثير من الحليب وقليل من الرغوة. بماذا تنصحينني؟",
    ingredients: [0, 1, 0],
  },
  {
    name: "شوكولاتة ساخنة",
    request:
      "أريد شرابًا دافئًا بطعم الشوكولاتة، من دون قهوة، مع كريمة على الوجه.",
    ingredients: [1, 1, 2],
  },
  {
    name: "موكا مثلّجة",
    request: "أشتهي قهوة باردة مع الثلج وصلصة الشوكولاتة.",
    ingredients: [0, 2, 1],
  },
  {
    name: "لاتيه الماتشا",
    request: "أحب الشاي الأخضر المطحون مع الحليب الدافئ والرغوة.",
    ingredients: [2, 1, 0],
  },
  {
    name: "أمريكانو",
    request: "قهوة سوداء مع الماء الساخن، بلا حليب ولا إضافات من فضلك.",
    ingredients: [0, 0, 3],
  },
  {
    name: "كابتشينو",
    request: "رغوة كثيفة وقهوة ساخنة",
    ingredients: [0, 1, 5],
  },
  {
    name: "لاتيه الكراميل",
    request: "أفضل الكراميل المثلّج",
    ingredients: [0, 2, 4],
  },
  { name: "شاي بالكراميل", request: "شاي خفيف", ingredients: [3, 0, 4] },
];
const special = {
  name: "لاتيه الورد",
  request: "حليب دافئ بعبير الورد",
  ingredients: [0, 1, 6],
};
function recipeFor(i: number) {
  const n = serial(i);
  return ledger.roseAt && n >= ledger.roseAt && (n - ledger.roseAt) % 5 === 0
    ? special
    : drinks[n % drinks.length];
}
const menus = [
  ["قهوة مركّزة", "كاكاو", "ماتشا", "شاي"],
  ["ماء ساخن", "حليب دافئ", "حليب وثلج"],
  [
    "رغوة الحليب",
    "صلصة شوكولاتة",
    "كريمة",
    "بلا إضافات",
    "كراميل",
    "رغوة كثيفة",
    "شراب الورد",
  ],
];
const colors = [
  ["#80462b", "#582e27", "#88b965", "#d29348"],
  ["#ab6840", "#f7ce9d", "#f7e6cc"],
  [
    "#fff4d8",
    "#6c3e33",
    "#fff9ef",
    "transparent",
    "#b97034",
    "#fff9eb",
    "#fc9ab0",
  ],
];
const dessertIds = [
  "Honey cake",
  "Chocolate cake",
  "Strawberry cake",
  "Pancakes",
  "Berry pancakes",
  "Chocolate pancakes",
  "Cupcake",
  "Cookies",
  "Donut",
  "Pastry",
  "Carrot cake",
];

function served(sweet = false) {
  return s.done[sweet ? "desserts" : "drinks"] || 0;
}
const shopName = () =>
  s.cafeName
    ?.replace(/[^\u0621-\u065F\u0660-\u06690-9 ]/gu, "")
    .trim()
    .slice(0, 18) || "مقهى سما";
function manage() {
  const b = s.business,
    sweet = s.place === "dessert",
    machine = b.machine || 0;
  const palettes = sweet ? ["توت", "بنفسج", "مشمش"] : ["نعناع", "سماء", "ورد"];
  const theme = (sweet ? b.glaze : b.apron) || 0;
  const price = [35, 75][machine];
  const overview =
    row("الطلبات المكتملة", num(served(sweet))) +
    row("الإيرادات", coins((sweet ? b.sweetSales : b.sales) || 0));
  const choices =
    '<div class="vendor-swatches">' +
    palettes
      .map((name, i) =>
        btn(
          "biz:theme" + i,
          (sweet ? ["🍓", "🪻", "🍑"] : ["🌿", "🩵", "🌹"])[i] +
            " " +
            (i === theme ? "✓ " : "") +
            name,
          i === theme,
        ),
      )
      .join("") +
    "</div>";
  const naming =
    '<label for="shop-name">اسم المقهى</label><div class="vendor-name"><input id="shop-name" maxlength="18" autocomplete="off" value="' +
    shopName() +
    '">' +
    btn("biz:name", "حفظ") +
    "</div>";
  modal(
    sweet ? "إدارة المتجر" : "إدارة المقهى",
    "shop",
    (!sweet ? naming : "") +
      "<p>ألوان المكان</p>" +
      choices +
      (!sweet
        ? row(
            ["آلة القهوة", "آلة مطوّرة", "آلة احترافية"][machine],
            machine === 2
              ? "أعلى مستوى"
              : btn("biz:upgrade", "ترقية · " + coins(price), s.money < price),
          ) + "<small>+3 Coins · مهلة إضافية 15 ثانية</small>"
        : row(
            "فرن سريع",
            btn(
              "biz:oven",
              b.oven ? "مُطوّر" : "45 Coins",
              !!b.oven || s.money < 45,
            ),
          )) +
      (!sweet
        ? row(
            "🌹 لاتيه الورد · +8 Coins",
            btn(
              "biz:rose",
              b.roseAt ? "ضمن القائمة" : "32 Coins",
              !!b.roseAt || s.money < 32,
            ),
          )
        : "") +
      overview+'<section class="friends"><b>دفتر الأصدقاء</b><p>كل تقييم 4 نجوم أو أكثر يمنح قلبًا. عند 3 قلوب تحصلين على جوهرة و6 Coins إضافية للطلبات التالية في المحلّين.</p>'+Array.from({length:8},(_,i)=>'<span>'+guestName(i)+' '+("♥".repeat(Math.min(3,b[bond(i)]||0))+"♡".repeat(Math.max(0,3-(b[bond(i)]||0))))+'</span>').join("")+'</section>',
  );
}
function cupView() {
  const b = s.business;
  const n = b.stage || 0;
  const cold = recipeFor(selected).ingredients[1] === 2;
  const ingredients = Array.from({ length: n }, (_, i) => b["part" + i]);
  const layers = ingredients
    .map(
      (k, i) =>
        '<div class="vendor-layer-' +
        i +
        "-" +
        k +
        '" style="background:' +
        colors[i][k] +
        '"></div>',
    )
    .join("");
  return (
    '<div class="vendor-prep"><div id="mug" class="vendor-mug ' +
    (cold ? "iced " : "") +
    (n && !cold ? "vendor-warm" : "") +
    '">' +
    layers +
    "</div><div><b>الخطوة " +
    num(Math.min(3, n + 1)) +
    " من 3</b><br>" +
    ingredients.map((k, i) => menus[i][k]).join("، ") +
    "</div></div>"
  );
}
function resetDrink() {
  const b = s.business;
  for (const k of ["selection", "stage", "started", "part0", "part1", "part2"])
    delete b[k];
}

import { activity } from "./backend/monitor";
const ledger = s.business;
const sweet = () => s.place === "dessert";
const prefix = () => (sweet() ? "pastry" : "coffee");
const serial = (i: number) => ledger[prefix() + i] ?? i;
const wanted = (i: number) =>
  sweet() ? dessertIds[serial(i) % dessertIds.length] : recipeFor(i).name;
const labels = (i: number) => (sweet() ? item(wanted(i)) : wanted(i));
const guest = (i: number) => (i ? "guest2" : "guest");
let seats: Area,
  selected = 0;
const phase = (i: number) =>
  seats.things.find((o) => o.id === guest(i))?.node.userData.phase;
const waiting = (i: number) => phase(i) === "waiting";
const carrying = () => ledger[prefix() + "Tray"] || 0;
const active = () => ledger[prefix() + "Seat"] || 0;
const ready = (i: number) => carrying() && active() === i + 1;
const strip = document.createElement("div");
strip.id = "orders";
document.getElementById("ui")!.append(strip);
const trays = new Map<string, Obj>();
export function hasTray() {
  return (sweet() || s.place === "cafe") && !!carrying();
}
export function attachTray(root: Obj) {
  trays.clear();
  for (const kind of ["cafe", "dessert"]) {
    const tray = group(root, 0, 0.774, 0.49);
    rod(tray, gold, 0, 0, 0, 0.288, 0.033);
    if (kind === "dessert") cake(tray, 0, 0.021, 0, "#ff7f95", 0.74);
    else cup(tray, 0, 0.021, 0, "#42aa93", 0.876);
    bake(tray);
    tray.visible = false;
    trays.set(kind, tray);
  }
}
let signature = "";
export function updateOrders() {
  const business = sweet() || s.place === "cafe";
  if (!business && !signature) return;
  for (const [kind, tray] of trays)
    tray.visible = kind === s.place && !!carrying();
  document.getElementById("ui")!.classList.toggle("working", business);
  const html = business
    ? [1, 0]
        .map((i) => {
          const status = phase(i);
          const node = seats.things.find((o) => o.id === guest(i))?.node;
          if (node && status && node.userData.reported !== status) {
            node.userData.reported = status;
            activity(
              "customer:" +
                status +
                ":" +
                guestName(serial(i)) +
                ":" +
                labels(i),
              true,
            );
          }
          const text =
            status === "happy"
              ? "★ " + ledger[prefix() + "Stars" + i] + "/5"
              : status === "leaving"
                ? "إلى اللقاء"
                : status === "reading"
                  ? "تصفّح القائمة"
                  : !waiting(i)
                    ? "أهلًا وسهلًا"
                    : ready(i)
                      ? "توصيل 🛎️ " + labels(i)
                      : labels(i);
          return btn(
            "order:" + i,
            '<b>'+ (i+1) +' · '+guestName(serial(i)-(status==="leaving"||status==="happy"?2:0))+'</b><br>'+text,
            !waiting(i) || (!!carrying() && !ready(i)),
          );
        })
        .join("")
    : "";
  if (html !== signature) {
    strip.innerHTML = html;
    strip.classList.toggle("delivering", business && !!carrying());
    signature = html;
  }
  strip.hidden = !business || open();
}
export function shopScene(kind: "cafe" | "dessert") {
  const room = interior(
    kind === "dessert",
    (kind === "dessert" ? ledger.glaze : ledger.apron) || 0,
    ledger.machine || 0,
    serial,
  );
  seats = room.a;
  selected = Math.max(0, active() - 1);
  return room;
}
function station(i: number, go: (id: string) => void) {
  if (!waiting(i)) return toast("انتظري حتى يختار الضيف طلبه");
  if (carrying()) {
    go(guest(active() - 1));
    return;
  }
  if (active() && active() !== i + 1) {
    if (!sweet()) resetDrink();
    ledger[prefix() + "Start"] = 0;
  }
  ledger[prefix() + "Seat"] = i + 1;
  selected = i;
  ledger[prefix() + "Start"] ||= Date.now();
  go("machine");
}
const craftKey=(i:number)=>prefix()+"Signature"+i;

function ticket(n:number){
 const hearts=ledger[bond(n)]||0;
 return '<div class="ticket"><span>'+["🐱","🐶","🐹","🐰","🐨","🐻","🐼","🦊"][n%8]+'</span><div><strong>'+guestName(n)+'</strong> '+(hearts>=3?"صديق القرية":"قلوب "+hearts+" / 3")+'<br><small>'+("♥".repeat(Math.min(3,hearts))+"♡".repeat(Math.max(0,3-hearts)))+' · '+(sweet()?"أحب التزيين بالفراولة":recipeFor(selected).request)+'</small></div></div>'
}
function machine() {
  if (active() && !waiting(selected))
    return toast("انتظري عودة الضيف إلى طاولته");
  if (!waiting(selected)) selected = waiting(0) ? 0 : 1;
  if (!waiting(selected)) return toast("الضيوف في الطريق");
  if (carrying()) return toast("وصّلي الطلب أولًا");
  ledger[prefix() + "Seat"] = selected + 1;
  ledger[prefix() + "Start"] ||= Date.now();
  const title = guestName(serial(selected)) + " · " + labels(selected);
  if (sweet()) {
    const k = wanted(selected);
    modal(
      title,
      "shop",
      ticket(serial(selected))+'<div class="serve-art">' +
        dishArt(k) +
        "</div>" +
        btn(
          "biz:pack",
          "ضعيها على الصينية · " + coins(prices[k] + 6 + (ledger.oven ? 3 : 0)),
          !s.bag[k],
        ) +
        (s.bag[k]?bonusArt(craftKey(selected),true):"")+
        btn("bakebook", "اخبزي الآن"),
    );
    return;
  }
  const recipe = recipeFor(selected),
    b = ledger,
    n = b.stage || 0;
  const choices =
    n < 3
      ? '<div class="vendor-list">' +
        menus[n]
          .slice(0, ledger.roseAt ? 7 : 6)
          .map((x, i) =>
            btn(
              "biz:step" + i,
              '<span style="font-size:25px">' +
                [
                  ["☕", "🍫", "🍵", "🫖"],
                  ["♨️", "🥛", "🧊"],
                  ["🥛", "🍫", "🍦", "✕", "🍯", "☁️", "🌹"],
                ][n][i] +
                "</span> " +
                x,
            ),
          )
          .join("") +
        "</div>"
      : bonusArt(craftKey(selected),false)+btn("biz:serve", "ضعي الفنجان على الصينية") +
        (s.bag.Cookies ? btn("biz:combo","🍪 مع كوكيز المخبز · +32 Coins"):"")+
        (s.bag.Tulip ? btn("biz:flower", "مع توليب · +10 Coins") : "") +
        (s.bag.Strawberry ? btn("biz:berry", "مع فراولة · +8 Coins") : "");
  modal(
    title,
    "shop",
    ticket(serial(selected))+'<div class="vendor-guide">' +
      ["يروق لي التوليب", "أنا مستعجل", "أحب الفراولة"][serial(selected) % 3] +
      " · " +
      recipe.ingredients
        .map(
          (v, j) =>
            '<span style="opacity:' +
            (j < n ? 0.5 : 1) +
            '">' +
            menus[j][v] +
            "</span>",
        )
        .join(" ← ") +
      "</div>" +
      cupView() +
      choices +
      (n ? btn("biz:reset", "إعادة التحضير") : ""),
  );
  document
    .querySelectorAll<HTMLButtonElement>(".vendor-list button")
    .forEach(bindDrag);
}
function deliver(i: number, act: (a: string) => void) {
  if (!ready(i) || !waiting(i)) return;
  const b = ledger,
    p = prefix(),
    n = serial(i),
    m = b.machine || 0;
  const fast =
    Date.now() - b[p + "Start"] < (n % 3 === 1 ? 40000 : 65000) + m * 15000;
  const favorite =
    !sweet() &&
    ((n % 3 === 0 && carrying() === 2) || (n % 3 === 2 && carrying() === 3));
  const rating = Math.max(
    1,
    Math.min(5, 4 + Number(fast) + Number(favorite) - (b[p + "Mistakes"] || 0)),
  );
  b[p + "Mistakes"] = 0;
  const hearts=b[bond(n)]||0;
  const bonus=b[craftKey(i)]||0;
  const pay = bonus+(s.garden.stage&&s.daily.music?8:0)+(hearts>=3?6:0)+(carrying()===4?32:0)+
    (s.garden.tips ? 5 : 0) +
    (sweet()
      ? prices[wanted(i)] + 6 + (fast ? 4 : 0) + (b.oven ? 3 : 0)
      : 12 +
        (recipeFor(i) === special ? 8 : 0) +
        (favorite ? 5 : 0) +
        rating +
        (fast ? 4 : 0) +
        m * 3 +
        (carrying() === 2 ? 10 : carrying() === 3 ? 8 : 0));
  const sales = sweet() ? "sweetSales" : "sales",
    done = sweet() ? "desserts" : "drinks";
  const servedLabel = labels(i);
  if(rating>=4)befriend(n);
  b[craftKey(i)]=0;
  b[p + "Stars" + i] = rating;
  b[p + i] = n + 2;
  b[sales] = (b[sales] || 0) + pay;
  b[p + "Tray"] = b[p + "Seat"] = b[p + "Start"] = 0;
  s.done[done] = (s.done[done] || 0) + 1;
  s.daily[done] = (s.daily[done] || 0) + 1;
  if (((s.done.drinks || 0) + (s.done.desserts || 0)) % 5 === 0) s.crystals++;
  earn(pay);
  activity("serve:" + servedLabel + ":" + rating);
  act("cheer");
  fx("reward");
  toast(guestName(n)+" · "+"★".repeat(rating)+"   +"+pay+" Coins"+(hearts===2&&rating>=4?" · صداقة جديدة 💎":bonus?" · تحفة!":""));
}
export function shopAction(
  key: string,
  act: (a: string, t?: number) => void,
  rebuild: () => void,
  go: (id: string) => void,
) {
  const b = ledger,
    action = key.split(":")[1],
    idx = Number(action.slice(-1)),
    p = prefix();
  if (key.startsWith("order:")) {
    station(idx, go);
    return;
  }
  if (key.startsWith("visit:")) {
    if (action === "manage") return manage();
    if (action === "machine") return machine();
    const i = Number(action === "guest2" || action === "table2");
    if (ready(i)) return deliver(i, act);
    if (carrying()) return toast("الطلب للطاولة " + active());
    if (!waiting(i)) return toast("انتظري قليلًا");
    fx("customer");
    station(i, go);
    return;
  }
  const sweet = s.place === "dessert";
  if(action==="signature"&&waiting(selected)&&!carrying()&&(sweet?s.bag[wanted(selected)]:b.stage===3)){challenge(craftKey(selected),sweet,serial(selected),machine);return}
  if (action === "rose" && !sweet && !b.roseAt && spend(32)) {
    b.roseAt = Math.max(serial(0), serial(1)) + 1;
    fx("unlock");
    manage();
    toast("أُضيف لاتيه الورد للطلبات القادمة");
    return;
  }
  if (action === "oven" && sweet && !b.oven && spend(45)) {
    b.oven = 1;
    fx("unlock");
    manage();
    return;
  }
  if (action === "manage") manage();
  else if (action === "name" && !sweet) {
    const input = document.querySelector<HTMLInputElement>("#shop-name");
    const name = input?.value
      .replace(/[^\u0621-\u065F\u0660-\u06690-9 ]/gu, "")
      .trim()
      .slice(0, 18);
    if (!name) {
      toast("اكتبي اسم المقهى بالحروف العربية.");
      return true;
    }
    s.cafeName = name;
    manage();
    toast("تم حفظ اسم المقهى");
  } else if (action === "upgrade" && !sweet) {
    const n = b.machine || 0;
    if (n < 2 && spend([35, 75][n])) {
      b.machine = n + 1;
      fx("unlock");
      rebuild();
      manage();
      toast("تمّت ترقية آلة القهوة");
    }
  } else if (/^theme[0-2]$/.test(action)) {
    b[sweet ? "glaze" : "apron"] = idx;
    fx("place");
    closeMenu();
    rebuild();
    toast("تغيّرت ألوان المكان");
  } else if (action === "sweets") {
    closeMenu();
    go("machine");
  } else if (action === "reset") {
    resetDrink();
    machine();
  } else if (
    !sweet &&
    /^step[0-6]$/.test(action) &&
    menus[b.stage || 0]?.[idx]
  ) {
    const n = b.stage || 0,
      recipe = recipeFor(selected);
    if (recipe.ingredients[n] !== idx) {
      b[p + "Mistakes"] = (b[p + "Mistakes"] || 0) + 1;
      fx("error");
      toast("جرّبي " + menus[n][recipe.ingredients[n]]);
      return;
    }
    fx(["coffee", "pour", "mix"][n]);
    act("cook");
    b["part" + n] = idx;
    b.stage = n + 1;
    machine();
  } else if (
    waiting(selected) &&
    !carrying() &&
    ((sweet && action === "pack" && s.bag[wanted(selected)]) ||
      (!sweet &&
        b.stage === 3 &&
        (action==="serve"||action==="flower"&&s.bag.Tulip>0||action==="berry"&&s.bag.Strawberry>0||action==="combo"&&s.bag.Cookies>0)))
  ) {
    if (sweet) give(wanted(selected), -1);
    else resetDrink();
    if (action === "flower") give("Tulip", -1);
    if (action === "berry") give("Strawberry", -1);
    if(action==="combo")give("Cookies",-1);
    b[p + "Tray"] = action==="combo"?4:action === "flower" ? 2 : action === "berry" ? 3 : 1;
    fx("place");
    closeMenu();
    toast("جاهز! اضغطي على توصيل إلى " + guestName(serial(selected)));
  }
  return true;
}
