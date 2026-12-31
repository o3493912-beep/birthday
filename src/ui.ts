import "./style.css";
import {compass} from "./lanterns";
import { s, level, problem } from "./state";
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
  `<button data-do="${id}" aria-label="${name}">${icon(id === "local" ? "shop" : id)}<span>${name}</span></button>`;
$("ui").innerHTML = `
<button id="player" data-do="profile" class="pill"><div id="portrait">${icon("face")}</div><div><div class="name">سما <small id="level"></small></div><div id="bar"><div id="xp"></div></div><div id="vitals"></div></div></button>
<button class="pill" id="money" data-do="rewards"><span class="cash">${icon("coin")}<b id="amount"></b></span><span class="ruby"><svg viewBox="0 0 40 36"><path fill="#7751ce" d="M1 12L10 1H30L39 12L20 35Z"/><path fill="#9be6ff" d="M1 12L10 1H30L39 12Z"/><path fill="#4fa8f6" d="M1 12H39L20 35Z"/><path fill="#e9ffff" d="M11 12L20 1L29 12Z"/><path fill="#9965ee" d="M11 12H29L20 35Z"/></svg><b id="gems"></b></span></button>
<button id="story" data-do="tale:book"></button>
<div id="clock" class="pill"></div>
${circle("gear", "الإعدادات").replace("<button", '<button id="gear"')}
<button id="quest" data-do="bag">${icon("bag")} الحقيبة</button>
<nav id="dock" aria-label="القائمة">${dock("local", "المكان")}${dock("home", "التزيين")}${dock("map", "الخريطة")}</nav>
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
  const change=s.money-Number($("money").dataset.balance??s.money);
  if(change){
   const label=document.createElement("span");label.className="cashFlow";label.textContent=(change>0?"+":"")+change+" Coins";label.style.background=change>0?"#186552":"#963f48";
   $("money").append(label);setTimeout(()=>label.remove(),1800);
  }
  $("money").dataset.balance=String(s.money);
  $("amount").textContent = num(s.money) + " Coins";
  $("gems").textContent = String(s.crystals);
  $("money").setAttribute("aria-label",s.money+" Coins · جواهر "+s.crystals);
  $("story").textContent="🏮 "+compass();
  $("story").classList.toggle("glint",compass().includes("✨"));
  const decor = $("dock").querySelector<HTMLButtonElement>("[data-do=home]")!;
  const label = (
    {
      home: "البيت",
      garden: "الحديقة",
      annex: "الاستوديو",
      cafe: "المقهى",
      dessert: "المحلّ",
    } as Record<string, string>
  )[s.place];
  decor.hidden = !label;
  decor.querySelector("span")!.textContent = "تزيين " + label;
  $("dock").querySelector("[data-do=local] span")!.textContent =
    (
      {
        square:"الساحة", home: "المطبخ",
        garden: "المزرعة",
        annex: "الموسيقى",
        cafe: "الطلبات",
        dessert: "المخبز",
        craft: "الهدايا",
        orchard: "القطف",
        studio: "الأقمشة",
      } as Record<string, string>
    )[s.place] || "المكان";
  $("place").querySelector("span")!.textContent =
    s.place === "cafe" ? s.cafeName : places[s.place];
  clock();
  if (problem && reported !== problem) {
    toast(problem);
    reported = problem;
  }
}
export function clock() {
  $("vitals").innerHTML =
    `<span aria-label="الطاقة">⚡${Math.ceil(s.energy)}</span><span aria-label="الشبع" style="color:${s.hunger < 25 ? "#c1323e" : "#357361"}">🍴${Math.ceil(s.hunger)}</span>`;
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
  for (const b of $("dock").querySelectorAll("button"))
    b.classList.toggle("active", b.dataset.do === art);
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
  $("dock").querySelector(".active")?.classList.remove("active");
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
