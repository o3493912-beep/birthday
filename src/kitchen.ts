import { s, level, give, save, stock, spend, record } from "./state";
import { modal, button, $, toast, hud } from "./ui";
import { num, item, coins } from "./arabic";
import { fx } from "./audio";
import "./kitchen.css";

const base = ["Milk", "Egg", "Flour"];
const dishes = [
  { name: "Pancakes", needs: base, lv: 1, cake: false, tint: "#f4ad41" },
  {
    name: "Berry pancakes",
    needs: [...base, "Strawberry"],
    lv: 1,
    cake: false,
    tint: "#f78f86",
  },
  {
    name: "Chocolate pancakes",
    needs: [...base, "Cocoa", "Sugar"],
    lv: 2,
    cake: false,
    tint: "#9c5a37",
  },
  {
    name: "Honey cake",
    needs: [...base, "Honey"],
    lv: 1,
    cake: true,
    tint: "#ffc451",
  },
  {
    name: "Chocolate cake",
    needs: [...base, "Cocoa", "Sugar"],
    lv: 2,
    cake: true,
    tint: "#904c36",
  },
  {
    name: "Strawberry cake",
    needs: [...base, "Strawberry", "Sugar"],
    lv: 3,
    cake: true,
    tint: "#fc8b98",
  },
  ...["Cupcake", "Cookies", "Donut", "Pastry", "Carrot cake"].map(
    (name, i) => ({
      name,
      needs: [...base, ["Sugar", "Cocoa", "Sugar", "Honey", "Carrot"][i]],
      cake: true,
      lv: i < 2 ? 1 : 2,
      tint: ["#f4b896", "#bf8958", "#eca867", "#e3ac57", "#ff9638"][i],
    }),
  ),
];
type Dish = (typeof dishes)[number];
type Phase =
  | "book"
  | "bowl"
  | "mix"
  | "pan"
  | "pour"
  | "tray"
  | "oven"
  | "decorate"
  | "done";
let recipe = dishes[0],
  phase: Phase = "book",
  whisk = 0,
  topping = -1,
  station = false,
  cooked = false;
const added = new Set<string>();
const missing = () => recipe.needs.filter((k) => !(s.bag[k] > 0));
const price = () => missing().reduce((total, k) => total + (stock[k] || 0), 0);
const unlocked = (d: Dish) => level() >= d.lv || s.recipes[d.name];
const lesson = (d: Dish) => d.lv * 6;
const names = (a: string[]) => a.map((k) => item(k)).join("، ");
const toppers = ["زهر السكر", "قلوب وردية", "نجوم ذهبية"];
const action = (key: string, text: string, off = false) =>
  button("cook:" + key, text, off);
const svg = (w: number, h: number, art: string) =>
  `<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" fill="none" stroke="#824b32" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;

// Inline artwork keeps icons crisp on high-density screens without image downloads.
const pantry: Record<string, string> = {
  Carrot:
    '<path fill="#f87c27" d="M12 21L47 14L37 60Z"/><path stroke="#549329" stroke-width="8" d="M29 20L19 4M31 20L38 3"/>',
  Milk: '<path fill="#fffefa" d="M20 12H44V23Q51 29 51 36V53Q51 59 45 59H19Q13 59 13 53V36Q13 29 20 23Z"/><rect fill="#74bfb3" x="18" y="5" width="28" height="10" rx="4"/><path fill="#9adcef" d="M13 34H51V51H13Z"/><path fill="white" d="M32 32Q44 47 32 49Q20 47 32 32Z"/>',
  Egg: '<path fill="#ffd397" d="M53 38C53 66 11 66 11 38C11 25 21 5 32 5C43 5 53 25 53 38Z"/><path d="M20 33Q22 22 28 18" stroke="#fff3c9" stroke-width="6"/><path d="M27 43H29M37 29H39M37 47H39" stroke="#e29b60"/>',
  Flour:
    '<path fill="#f9dab4" d="M14 7H50L47 22Q57 33 54 56Q32 61 10 56Q7 33 17 22Z"/><path d="M14 14H50" stroke="#c8814b"/><path fill="#fff4db" d="M32 56C6 56 6 22 32 22C58 22 58 56 32 56Z"/><path d="M32 49V31M32 36L26 31M32 42L24 37M32 47L25 43M32 36L38 31M32 42L40 37M32 47L39 43" stroke="#cc8935"/>',
  Sugar:
    '<path fill="#fff4e7" d="M5 29L21 22L36 29V48L20 56L5 48ZM28 34L43 27L59 35V52L43 60L28 53ZM17 10L32 4L48 11V28L32 36L17 29Z"/><path d="M17 10L32 17L48 11M32 17V36M28 34L43 42L59 35M43 42V59M5 29L20 37L27 34M20 37V56" stroke="#bc987e"/>',
  Cocoa:
    '<rect fill="#b86c4b" x="12" y="9" width="40" height="50" rx="6"/><rect fill="#ffb453" x="9" y="5" width="46" height="12" rx="5"/><rect x="12" y="23" width="40" height="29" fill="#ffe6a7"/><ellipse transform="rotate(35 32 37)" cx="32" cy="37" rx="8" ry="12" fill="#bb8152"/><path d="M39 27Q29 31 33 37Q34 43 25 47"/>',
  Honey:
    '<path fill="#ffa929" d="M16 17H48Q56 26 54 47Q52 60 41 60H23Q12 60 10 47Q8 26 16 17Z"/><rect x="12" y="6" width="40" height="11" fill="#b46448" rx="4"/><path fill="#ffdd5d" d="M16 17H48V28Q41 34 39 26V36Q35 43 30 36V27Q26 32 22 27V24Q14 29 16 17Z"/><path fill="#fff6dc" d="M11 37H53V51H11Z"/><path fill="#ffbd2d" d="M24 44L28 37H36L40 44L36 51H28Z"/>',
  Strawberry:
    '<path fill="#fc5562" d="M32 17Q3 11 10 33Q16 53 32 60Q48 54 54 33Q60 11 32 17Z"/><path fill="#87bd51" d="M32 14Q22 6 12 12L22 19L16 26L30 23L35 29L38 22L49 24L43 17L54 12L38 11L40 4H32Z"/><path d="M20 31V33M29 36V38M39 31V33M37 43V45M29 50V51M46 37V38" stroke="#ffe499"/>',
};

const garnish = [
  `<g fill="#fffbdd">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-7" rx="4.8" ry="6" transform="rotate(${a})"/>`).join("")}<circle r="4" fill="#ffbd27"/></g>`,
  '<path fill="#fd637a" d="M0 10C-26 -8 -5 -16 0 -6C5 -16 26 -8 0 10Z"/>',
  '<path fill="#ffda46" d="M0 -13L4 -4L13 -3L6 4L8 12L0 8L-8 12L-6 4L-13 -3L-4 -4Z"/>',
];
function plate(d: Dish, decoration = -1) {
  const fruit = d.needs.includes("Strawberry"),
    choc = d.needs.includes("Cocoa");
  const icing = fruit ? "#ffbdcc" : choc ? "#6e362e" : "#fff0b9";
  const saucer = `<ellipse cx="97" cy="97" rx="93" ry="25" fill="#9ddad1"/>
 <ellipse cx="97" cy="94" rx="91" ry="22" fill="#fbfff6"/>`;
  const glaze = ["#fc729b", "#77cabc", "#ad6b48"][decoration] || "#fff4ce";
  const variants: Record<string, string> = {
    Cupcake:
      '<path fill="#de8056" d="M48 60H146L131 103H63Z"/><path d="M51 64Q38 49 66 44Q64 28 92 30L106 12Q113 35 127 37Q145 38 141 53Q161 70 51 64" fill="' +
      glaze +
      '"/><circle cx="97" cy="20" r="10" fill="#e94356"/>',
    Donut:
      '<ellipse cx="96" cy="77" rx="53" ry="26" stroke="#b76732" stroke-width="32" fill="none"/><ellipse cx="96" cy="66" rx="53" ry="26" stroke="' +
      glaze +
      '" stroke-width="32" fill="none"/><path stroke="#ef9931" stroke-width="5" d="M48 53l14 6m25 23l-8 9m49-48l-7 9m21 17l9 4"/>',
    Cookies: [0, 1, 2]
      .map(
        (i) =>
          '<g transform="translate(' +
          [60, 118, 92][i] +
          " " +
          [80, 80, 51][i] +
          ')"><ellipse rx="41" ry="26" fill="#d28a45" stroke="' +
          glaze +
          '" stroke-width="6"/><circle r="5"/><circle cx="-19" cy="8" r="4"/><circle cx="16" cy="-12" r="5"/></g>',
      )
      .join(""),
    Pastry:
      '<path fill="#e69537" d="M14 98Q62 -14 166 78L178 103Q91 71 14 98"/><path stroke="' +
      glaze +
      '" stroke-width="8" fill="none" d="M52 55L72 92M89 39L96 91M126 52L117 92"/>',
  };
  if (variants[d.name]) return svg(194, 126, saucer + variants[d.name]);
  if (!d.cake) {
    const syrup = fruit ? "#db455e" : choc ? "#592f26" : "#e78328";
    const topping = fruit
      ? `<g transform="translate(99 42) rotate(-16) scale(.65) translate(-32,-32)">${pantry.Strawberry}</g>`
      : choc
        ? '<path fill="#85452f" d="M76 39L99 31L121 39L120 48L97 55L76 48Z"/><path stroke="#d79771" d="M77 39L98 46L120 39M88 35L109 43M110 35L87 42"/>'
        : '<rect transform="rotate(-10 97 45)" x="78" y="34" width="39" height="23" rx="5" fill="#ffe68c" stroke="#b6672f"/>';
    return svg(
      194,
      126,
      `${saucer}
    ${[0, -14, -28, -42].map((dy, i) => `<g transform="translate(${i % 2 ? 3 : -3} ${dy})"><path d="M32 90Q22 112 97 112Q172 112 162 90Z" fill="${d.tint}"/><ellipse cx="97" cy="90" rx="66" ry="15" fill="#ffda86"/></g>`).join("")}
    <path fill="${syrup}" stroke="none" d="M47 48Q47 37 98 38Q148 36 150 48V71Q145 80 139 71V53Q121 59 111 57V65Q107 76 101 65V58H73V85Q67 96 61 85V54Q47 51 47 48Z"/>
    ${topping}`,
    );
  }
  const top =
    decoration >= 0
      ? garnish[decoration]
      : fruit
        ? `<g transform="scale(.49) translate(-32,-32)">${pantry.Strawberry}</g>`
        : choc
          ? '<path fill="#d4976a" d="M0 -10L12 -1L0 10L-12 1Z"/>'
          : garnish[0];
  return svg(
    194,
    126,
    `
 ${saucer}
 ${[0, -24].map((y, i) => `<g transform="translate(0 ${y})"><path fill="${d.tint}" d="M33 76H161V94C161 117 33 117 33 94Z"/><ellipse cx="97" cy="76" rx="64" ry="17" fill="${i ? icing : "#fffae4"}"/></g>`).join("")}
 <path fill="${icing}" stroke="none" d="M36 52H158V67Q148 85 139 65Q126 71 121 69V79Q114 89 107 79V66H74V79Q66 89 58 79V62Q48 72 41 62Z"/>
 <g stroke-width="2.2">${[
   [-43, 0],
   [-22, -10],
   [0, 3],
   [22, -10],
   [43, 0],
 ]
   .map(([x, y]) => `<g transform="translate(${97 + x} ${45 + y})">${top}</g>`)
   .join("")}</g>`,
  );
}
// Each cake recipe keeps its latest decoration in the shop's display.
export function dishArt(name: string) {
  const d = dishes.find((d) => d.name === name);
  const deco = s.business["icing:" + name];
  return d ? plate(d, garnish[deco] ? deco : -1) : "";
}
function bowlArt() {
  const fill = added.size / recipe.needs.length;
  return svg(
    228,
    132,
    `
 <ellipse fill="#cfac6f" stroke="none" opacity=".35" cx="114" cy="122" rx="78" ry="9"/>
 <path fill="#74c9b7" d="M18 53H210Q200 125 114 125Q28 125 18 53Z"/>
 <path fill="none" stroke="#fff2d8" stroke-width="8" d="M31 76Q114 112 197 76"/>
 <ellipse cx="114" cy="54" rx="98" ry="28" fill="#faffef"/>
 ${fill > 0 ? `<ellipse cx="114" cy="${70 - 15 * fill}" rx="${36 + 54 * fill}" ry="${8 + 13 * fill}" fill="${recipe.tint}" stroke="none"/><g stroke="#fff2be"><path d="M97 65Q116 70 133 65"/> ${whisk ? '<path d="M56 54Q71 43 89 46M139 58Q153 58 166 52"/>' : ""}</g>` : ""}
 ${phase === "mix" ? '<g class="k-whisk"><path fill="#f58562" d="M121 57L164 5Q172 -1 177 11L133 64Z"/><ellipse cx="120" cy="58" rx="19" ry="9" fill="#ffd580" transform="rotate(-25 120 58)"/></g>' : ""}
 `,
  );
}
function hotArt() {
  if (!recipe.cake)
    return svg(
      225,
      142,
      `
 <path d="M138 82L212 108" stroke-width="23"/><path d="M138 82L212 108" stroke="#df8249" stroke-width="15"/>
 <ellipse cx="89" cy="71" rx="81" ry="66" fill="#534242"/>
 <ellipse class="k-cooked" cx="89" cy="71" rx="66" ry="53" fill="${recipe.tint}"/>
 <g class="k-bubbles" fill="#ffe4b5" stroke-width="1.5">${[
   [44, 58],
   [77, 92],
   [110, 44],
   [133, 77],
   [82, 56],
   [111, 101],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`)
   .join("")}</g>`,
    );
  return svg(
    228,
    142,
    `
 ${phase === "oven" ? '<rect x="6" y="3" width="216" height="135" rx="16" fill="#e97755"/><path d="M12 33H216"/><path d="M29 18H84" stroke-width="8"/><g fill="#ffe8bf"><circle cx="171" cy="18" r="9"/><circle cx="198" cy="18" r="9"/></g><rect x="19" y="42" width="190" height="86" fill="#783928" rx="10"/><rect class="k-oven" x="22" y="44" width="184" height="82" fill="#ffaf46" rx="10" stroke="none"/>' : ""}
 <ellipse cx="114" cy="101" rx="86" ry="13" fill="#74341f" opacity=".25"/>
 <path fill="#66adae" d="M33 72L43 104Q114 128 185 104L195 72Z"/>
 <ellipse cx="114" cy="72" rx="81" ry="19" fill="#d1eee5"/>
 <ellipse class="${phase === "oven" ? "k-rise" : ""}" cx="114" cy="73" rx="73" ry="15" fill="${recipe.tint}" />
 ${phase === "tray" ? '<path class="k-stream" d="M113 10V69" stroke-width="16" stroke="' + recipe.tint + '"/>' : ""}`,
  );
}

export function recipes(byStove: boolean) {
  station = byStove;
  phase = "book";
  const order = s.place === "dessert" ? [3, 4, 5, 0, 1, 2] : [0, 1, 2, 3, 4, 5];
  order.push(...dishes.slice(6).map((_, i) => i + 6));
  const rows = order
    .map((i) => {
      const d = dishes[i],
        available = unlocked(d);
      return `<div class="k-entry">${dishArt(d.name)}
 <span>${item(d.name)}<small>${available ? names(d.needs) : "متاحة مجانًا في المستوى " + num(d.lv)}</small></span>
 ${available ? (byStove ? action("recipe:" + i, "حضّري") : button("stove", "إلى الموقد")) : action("learn:" + i, "تعلّمي الآن · " + coins(lesson(d)), s.money < lesson(d))}</div>`;
    })
    .join("");
  modal(
    "دفتر الوصفات",
    "journal",
    `<section class="kitchen"><p>اشتري ما ينقصك من مؤونة المخبز. الفراولة والجزر من حديقتكِ.</p>${button("ingredients", "🧺 المؤونة")}${rows}</section>`,
  );
}

function show(content: string) {
  modal(
    item(recipe.name),
    "journal",
    `<section class="kitchen">${content}</section>`,
  );
}
function bowl() {
  const needs = missing(),
    unavailable = needs.some((k) => !stock[k]);
  show(`<p>اسحبي المكوّنات إلى الوعاء أو اضغطي عليها لإضافتها.</p>
 <div class="k-mise"><div class="k-ingredients">
 ${recipe.needs.map((k) => `<button type="button" data-do="cook:add:${k}" ${added.has(k) || !s.bag[k] ? "disabled" : ""} class="${added.has(k) ? "k-added" : ""}">${svg(64, 64, pantry[k])}<span>${item(k)}</span><small>${added.has(k) ? "✓" : s.bag[k] ? "× " + num(s.bag[k]) : "ينقصك"}</small></button>`).join("")}
 </div>
 <div id="bowl" class="k-bowl">${bowlArt()}</div></div>
 ${needs.length ? (unavailable ? "<p>ازرعي " + names(needs.filter((k) => !stock[k])) + " واحصدي المحصول أوّلًا.</p>" + button("map", "الخريطة") : action("stock", "اشتري الناقص · " + coins(price()), s.money < price()) + "<small>رصيدك " + coins(s.money) + "</small>") : action("mix", "اخفقي الخليط · " + num(added.size) + " من " + num(recipe.needs.length), added.size !== recipe.needs.length)}`);
  document
    .querySelectorAll<HTMLButtonElement>(".k-ingredients button:enabled")
    .forEach(bindDrag);
}

// Capturing the pointer lets one finger travel outside the chip. A short tap still
// reaches the same accessible button, while a failed drag never adds the item.
export function bindDrag(b: HTMLButtonElement) {
  let x = 0,
    y = 0,
    pointer = -1,
    moved = false;
  const target = $("bowl") ?? $("mug") ?? $("gift");
  const over = (event: PointerEvent) => {
    const box = target.getBoundingClientRect();
    return (
      event.clientX > box.left - 15 &&
      event.clientX < box.right + 15 &&
      event.clientY > box.top - 15 &&
      event.clientY < box.bottom + 15
    );
  };
  // A tap commits at pointerup. Suppress the later compatibility click on
  // whichever ingredient has appeared underneath the finger in the next step.
  b.addEventListener(
    "touchend",
    (e) => {
      if (e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  b.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    x = e.clientX;
    y = e.clientY;
    pointer = e.pointerId;
    moved = false;
    b.setPointerCapture(pointer);
  };
  b.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    moved = true;
    b.classList.add("k-lift");
    b.style.transform = `translate(${dx}px,${dy - 19}px) rotate(-5deg)`;
    target.classList.toggle("k-over", over(e));
  };
  b.onclick = (e) => {
    if (moved && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  b.onpointerup = (e) => {
    if (e.pointerId !== pointer) return;
    const accepted = moved ? over(e) : e.pointerType === "touch";
    reset();
    if (accepted) b.click();
  };
  function reset() {
    pointer = -1;
    b.classList.remove("k-lift");
    b.style.removeProperty("transform");
    target.classList.remove("k-over");
  }
  b.onlostpointercapture = b.onpointercancel = reset;
}

function heat() {
  phase = recipe.cake ? "oven" : "pan";
  cooked = false;
  fx(recipe.cake ? "oven" : "pour");
  show(
    `<p>${recipe.cake ? "تفوح رائحة المخبوزات…" : "انتظري ظهور الفقاعات على السطح."}</p><div class="k-art">${hotArt()}</div>${action(recipe.cake ? "decorate" : "flip", "قيد الطهي…", true)}`,
  );
  const control =
    document.querySelector<HTMLButtonElement>(".kitchen .action")!;
  window.setTimeout(
    () => {
      if (!control.isConnected) return;
      cooked = true;
      control.disabled = false;
      control.textContent = recipe.cake
        ? "أخرجي الصينية وزيّني الحلوى"
        : "اقلبي البان كيك";
      fx("bake");
    },
    s.place === "dessert" && s.business.oven ? 1200 : recipe.cake ? 2800 : 1800,
  );
}
function decorate() {
  phase = "decorate";
  show(`<p>اختاري الزينة التي تفضّلينها.</p><div class="k-art" id="k-plate">${plate(recipe, topping)}</div>
 <div class="k-toppers">${toppers.map((name, i) => `<button aria-pressed="${topping === i}" data-do="cook:top:${i}">${svg(32, 32, '<g stroke-width="1.7" transform="translate(16 16)">' + garnish[i] + "</g>")}${name}</button>`).join("")}</div>
 ${action("pack", "غلّفي الحلوى", topping < 0)}`);
}

// A single commit at the end protects ingredients if the player leaves mid-bake.
import { activity } from "./backend/monitor";
function finish() {
  if (missing().length || added.size !== recipe.needs.length) return;
  phase = "done";
  added.clear();
  recipe.needs.forEach((k) => give(k, -1));
  give(recipe.name);
  if (recipe.cake) s.business["icing:" + recipe.name] = topping;
  const xp = recipe.cake ? 7 : 4;
  s.xp += xp;
  const bonus = record("cook") + (recipe.cake ? record("bake") : 0);
  activity("cooked:" + recipe.name);
  save();
  hud();
  fx("reward");
  show(`<div class="k-art k-ready">${plate(recipe, topping)}</div><p>أحسنتِ! أضفتِ طبقًا إلى الحقيبة.</p>
 <em>خبرة إضافية · ${num(xp)}${bonus ? "　مكافأة · " + coins(bonus) : ""}</em>
 ${s.place === "dessert" ? button("biz:sweets", "اعرضي الحلويات للبيع") : button("bag", "افتحي الحقيبة")}
 ${button("bag:2", "🧺 حلوياتي")}
 ${action("book", "وصفة أخرى")}`);
}

export function cook(
  key: string,
  act: (action: string, time?: number) => void,
): boolean {
  const [prefix, id, arg] = key.split(":");
  if (prefix !== "cook") return false;
  const dish = dishes[+arg];
  if (id === "book") {
    recipes(station);
  } else if (
    id === "learn" &&
    phase === "book" &&
    dish &&
    !unlocked(dish) &&
    spend(lesson(dish))
  ) {
    s.recipes[dish.name] = true;
    save();
    hud();
    fx("unlock");
    toast("تعلّمتِ وصفة " + item(dish.name));
    recipes(station);
  } else if (
    id === "recipe" &&
    phase === "book" &&
    station &&
    dish &&
    unlocked(dish)
  ) {
    recipe = dish;
    whisk = 0;
    topping = -1;
    added.clear();
    phase = "bowl";
    bowl();
  } else if (
    id === "stock" &&
    phase === "bowl" &&
    missing().every((k) => stock[k] > 0) &&
    spend(price())
  ) {
    missing().forEach((k) => give(k));
    save();
    hud();
    fx("pick");
    bowl();
  } else if (
    id === "add" &&
    phase === "bowl" &&
    recipe.needs.includes(arg) &&
    s.bag[arg] &&
    !added.has(arg)
  ) {
    added.add(arg);
    fx(
      arg === "Milk" || arg === "Honey"
        ? "pour"
        : arg === "Strawberry"
          ? "cut"
          : "place",
    );
    const chip = document.querySelector<HTMLButtonElement>(
      `[data-do="cook:add:${arg}"]`,
    )!;
    chip.disabled = true;
    chip.classList.add("k-added");
    chip.querySelector("small")!.textContent = "✓";
    $("bowl").innerHTML = bowlArt();
    const mix = document.querySelector<HTMLButtonElement>(
      '[data-do="cook:mix"]',
    );
    if (mix) {
      mix.disabled = added.size < recipe.needs.length;
      mix.textContent =
        "اخفقي الخليط · " + num(added.size) + " من " + num(recipe.needs.length);
    }
  } else if (
    id === "mix" &&
    (phase === "bowl" || phase === "mix") &&
    !missing().length &&
    added.size === recipe.needs.length
  ) {
    phase = "mix";
    whisk++;
    fx("mix");
    act("cook", 1);
    if (whisk < 3)
      show(
        `<p>واصلي الخفق حتى يتجانس الخليط.</p><div class="k-bowl">${bowlArt()}</div>${action("mix", "اخفقي · " + num(whisk) + " من " + num(3))}`,
      );
    else if (recipe.cake) {
      phase = "pour";
      show(
        `<p>أصبح الخليط ناعمًا.</p><div class="k-bowl">${bowlArt()}</div>${action("pour", "اسكبي الخليط في القالب")}`,
      );
    } else heat();
  } else if (id === "flip" && phase === "pan" && cooked) {
    act("cook", 1.61);
    finish();
  } else if (id === "pour" && phase === "pour") {
    phase = "tray";
    fx("pour");
    show(
      `<div class="k-art">${hotArt()}</div>${action("oven", "ضعي القالب في الفرن")}`,
    );
  } else if (id === "oven" && phase === "tray") {
    act("cook", 1.5);
    heat();
  } else if (id === "decorate" && phase === "oven" && cooked) {
    fx("oven");
    decorate();
  } else if (id === "top" && phase === "decorate" && toppers[+arg]) {
    topping = +arg;
    fx("place");
    decorate();
  } else if (id === "pack" && phase === "decorate" && topping >= 0) {
    act("cheer", 1.2);
    finish();
  }
  return true;
}
