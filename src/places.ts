import { s, record, earn } from "./state";
import { modal, button as btn, toast, closeMenu } from "./ui";
import { fx } from "./audio";
import {guestName} from "./vendorInterior";
import { places } from "./arabic";
const links: Record<string, string[][]> = {
  square:[["build","🏗️","عمارة القرية"],["go:beacon","🏮","شجرة الأمنيات"],["go:parcel","🧺","عربة الجيران"],["go:gate-cafe","☕","باب المقهى"],["go:gate-dessert","🧁","باب الحلويات"],["go:gate-home","🏠","المنزل"],["go:gate-garden","🌱","الحديقة"]],
  home: [
    ["go:fridge", "🧊", "طعام سما"],
    ["go:oven", "🍳", "تحضير وجبة"],
    ["go:sink", "🫧", "الجلي"],
    ["go:closet", "👗", "خزانتي"],
    ["go:bed", "🌙", "النوم"],
    ["ingredients", "🥚", "المؤونة"],
    ["kitty","🐈","العبي مع مشمشة"],
    ["go:sofa","🛋️","الأريكة"],
    ["go:seat2", "🪑", "استراحة"],
    ["go:exit", "🚪", "الحديقة"],
  ],
  garden: [
    ["go:hen", "🐔", "لوزة"],
    ["go:lamb", "🐑", "قطنة"],
    ["go:spring", "⛲", "النافورة"],
    ["go:mail", "💌", "البريد"],
    ["shop", "🌱", "البذور"],
    ["go:pond", "🐚", "البركة"],
    ["go:door", "🏠", "البيت"],
  ],
  cafe: [
    ["go:machine", "☕", "آلة القهوة"],
    ["biz:manage", "🪴", "إدارة المقهى"],
  ],
  dessert: [
    ["bakebook", "🧁", "دفتر الحلويات"],
    ["ingredients", "🧺", "المكوّنات"],
    ["biz:sweets", "🍰", "واجهة العرض"],
  ],
  annex: [
    ["go:piano", "🎹", "تدريب الذاكرة"],
    ["furniture", "🛋️", "الأثاث"],
  ],
  orchard: [
    ["go:display0", "🌹", "الورد"],
    ["go:display1", "🌷", "التوليب"],
    ["go:display2", "🌻", "دوّار الشمس"],
  ],
  craft: [
    ["go:display0", "🌹", "إكليل"],
    ["go:display1", "💌", "بطاقة"],
    ["go:display2", "🧺", "سلّة"],
  ],
  studio: [
    ["go:display0", "🧶", "نسج الصوف"],
    ["go:display1", "🪡", "التطريز"],
    ["go:display2", "👗", "القصّات"],
  ],
};
export function localMenu(decor = false) {
  const cards = decor
    ? [
        ["edit", "🎨", "تغيير التصميم"],
        ["furniture", "🛋️", "شراء الأثاث"],
        ["furniture:1", "📦", "ممتلكاتي"],
      ]
    : s.place==="square"?[...links.square,...[0,3,6].map(offset=>["pal:"+(s.day+offset)%8,"💌","هدية إلى "+guestName((s.day+offset)%8)])]: links[s.place] || [["styleShop", "👗", "خزانتي"]];
  modal(
    decor ? "تزيين " + places[s.place] : places[s.place],
    decor ? "home" : "map",
    '<div class="tiles">' +
      [
        ...cards,
        ...(!decor && s.place === "garden"
          ? s.plots.map((plot, i) => [
              "go:plot" + i,
              plot.crop === "Weeds"
                ? "🌿"
                : !plot.crop
                  ? "🪴"
                  : !plot.water
                    ? "💦"
                    : "🌱",
              "حوض " + (i + 1),
            ])
          : []),
      ]
        .filter(
          ([k]) =>
            !k.startsWith("go:") ||
            !["sofa","seat2", "bed", "closet"].includes(k.slice(3)) ||
            s.items[k.slice(3)],
        )
        .map(([k, img, name]) =>
          btn(
            k,
            "<i>" +
              img +
              "</i>" +
              name +
              (k === "go:sink"
                ? " · " + s.dirty
                : (k === "go:hen" || k === "go:lamb") && s.daily[k.slice(3)]
                  ? " ✓"
                  : ""),
          ),
        )
        .join("") +
      "</div>" +
      (!decor && s.place === "garden"
        ? "<p>🍅 أو 🍓 للوزة · 🥕 أو 🍓 لقطنة. خذي ماء النافورة واجمعي البيض والصوف لفتح مشاريع جديدة.</p>"
        : ""),
  );
}
let notes: number[] = [],
  index = 0,
  ready = false;
const sounds = ["keyLow", "keyMid", "keyHigh"];
export function music(key: string) {
  if (s.place !== "annex") return;
  if (s.daily.music) {
    toast("أنهيتُ تدريب اليوم 🎶");
    return;
  }
  if (key === "piano") {
    notes = Array.from({ length: 4 + Math.min(3, s.done.music || 0) }, () =>
      Math.floor(Math.random() * 3),
    );
    index = 0;
    ready = false;
    modal(
      "ذاكرة الإيقاع",
      "face",
      '<p id="listen">تذكّري ترتيب النغمات</p><div id="piano">' +
        sounds
          .map((_, i) => btn("note:" + i, ["🌷", "🌼", "🪻"][i], true))
          .join("") +
        "</div>",
    );
    const piano = document.getElementById("piano")!;
    notes.forEach((n, i) =>
      setTimeout(
        () => {
          if (!piano.isConnected) return;
          const b = piano.children[n];
          b.classList.add("lit");
          fx(sounds[n]);
          setTimeout(() => b.classList.remove("lit"), 430);
        },
        600 * i + 300,
      ),
    );
    setTimeout(
      () => {
        if (!piano.isConnected) return;
        ready = true;
        document.getElementById("listen")!.textContent = "دورك الآن";
        piano.querySelectorAll("button").forEach((b) => (b.disabled = false));
      },
      600 * notes.length + 300,
    );
  } else if (ready) {
    const n = +key.split(":")[1];
    fx(sounds[n]);
    if (n !== notes[index]) {
      ready = false;
      modal("جرّبي مرة أخرى", "face", btn("piano", "🎶 لحن جديد"));
      return;
    }
    index++;
    document.getElementById("listen")!.textContent = "🎵".repeat(index);
    if (index === notes.length) {
      ready = false;
      record("music");
      earn(12);
      if (s.done.music % 3 === 0) s.crystals++;
      closeMenu();
      toast("🎶 +12 Coins" + (s.done.music % 3 === 0 ? " · 💎 +1" : ""));
    }
  }
}
