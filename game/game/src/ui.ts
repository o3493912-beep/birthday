import "./style.css";
import { s, current, level, problem } from "./state";
import { icon } from "./icons";
import { num, places } from "./arabic";
import { fx } from "./audio";
export const $ = (id: string) => document.getElementById(id)!;
export const button = (id: string, text: string, off = false) =>
  `<button class="action" data-do="${id}" ${off ? "disabled" : ""}>${text}</button>`;
export const row = (text: string, action: string) =>
  `<div class="row"><span>${text}</span>${action}</div>`;
export const circle = (id: string, name: string) =>
  `<button class="round" data-do="${id}" aria-label="${name}">${icon(id)}</button>`;
const dock = (id: string, name: string) =>
  `<button data-do="${id}" aria-label="${name}">${icon(id)}<span>${name}</span></button>`;
$("ui").innerHTML = `
<button id="player" data-do="profile" class="pill"><div id="portrait">${icon("face")}</div><div><div class="name">سما <small id="level"></small></div><div id="bar"><div id="xp"></div></div></div></button>
<button class="pill" id="money" data-do="shop">${icon("coin")}<span id="amount"></span></button>
<div id="clock" class="pill"></div>
${circle("gear", "الإعدادات").replace("<button", '<button id="gear"')}
<button id="quest" data-do="journal"></button>
<nav id="dock" aria-label="القائمة">${dock("bag", "الحقيبة")}${dock("journal", "المهام")}${dock("shop", "السوق")}${dock("home", "التزيين")}${dock("map", "الخريطة")}</nav>
<button id="place" class="pill" data-do="map">${icon("map")}<span></span></button>
<div id="keys">تحرّكي بالأسهم أو انقري على وجهتك<br>اسحبي لتدوير الكاميرا</div>
<div id="stick" aria-label="عصا التحكّم"><div></div></div>
<button id="prompt" data-do="use" hidden></button><div id="edit" hidden></div>
<div id="modal" hidden></div><div role="status" id="toast" hidden></div>`;
let reported = "";
export function hud() {
  $("keys").hidden = !s.hints;
  $("level").textContent = "مستوى " + num(level());
  $("xp").style.width = (s.xp % 25) * 4 + "%";
  $("amount").textContent = num(s.money) + " Coins";
  const j = current();
  const msg = j
    ? j[1] +
      (j[2] > 1
        ? ' <bdi dir="ltr">' +
          num(s.done[j[0]] || 0) +
          "/" +
          num(j[2]) +
          "</bdi>"
        : "")
    : !s.daily.shell
      ? "ابحثي عن صدفة عند البركة"
      : !s.daily.wash
        ? "اغسلي الصحون"
        : "أتممتِ مهام اليوم";
  $("quest").innerHTML =
    icon("journal") +
    "<span><strong>" +
    (j ? "بداية جديدة" : "مهام اليوم") +
    "</strong>" +
    msg +
    "</span>";
  $("place").querySelector("span")!.textContent =
    s.place === "cafe" ? s.cafeName : places[s.place];
  clock();
  if (problem && reported !== problem) {
    toast(problem);
    reported = problem;
  }
}
export function clock() {
  const h = Math.floor(s.time / 60);
  $("clock").innerHTML =
    icon(h >= 18 || h < 6 ? "moon" : "sun") +
    "<span>اليوم " +
    num(s.day) +
    '</span><b></b><span><bdi dir="ltr">' +
    num(h % 12 || 12) +
    ":" +
    num(String(Math.floor(s.time % 60)).padStart(2, "0")) +
    "</bdi> " +
    (h < 12 ? "ص" : "م") +
    "</span>";
}
let timer = 0;
export function toast(msg: string) {
  $("toast").textContent = msg;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("toast").hidden = true), 2450);
}
document.addEventListener("audio-error", () =>
  toast("تعذّر تشغيل الصوت. تحقّقي من إعدادات المتصفّح."),
);
export function modal(title: string, art: string, body: string) {
  const el = $("modal");
  if (el.hidden) fx("open");
  el.hidden = false;
  const old = el.firstElementChild;
  const top = old?.getAttribute("aria-label") === title ? old.scrollTop : 0;
  el.innerHTML =
    '<article role="dialog" aria-modal="true"><header>' +
    icon(art) +
    "<span></span>" +
    circle("close", "إغلاق") +
    "</header>" +
    body +
    "</article>";
  el.firstElementChild!.setAttribute("aria-label", title);
  el.querySelector("header span")!.textContent = title;
  el.firstElementChild!.scrollTop = top;
}
export function closeMenu() {
  if (open()) fx("close");
  $("modal").hidden = true;
  $("modal").replaceChildren();
}
export const open = () => !$("modal").hidden;
export function prompt(name: string) {
  const el = $("prompt");
  if (el.dataset.name === name) return;
  el.dataset.name = name;
  el.hidden = !name;
  el.textContent = name;
}
