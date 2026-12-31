import type { Place } from "./arabic";
const pics: Record<string, string> = {
  Wool: "🧶",
  "Berry seed": "🌱🍓",
  "Carrot seed": "🌱🥕",
  "Tomato seed": "🌱🍅",
  "Rose cutting": "🌱🌹",
  "Tulip bulb": "🌱🌷",
  "Sunflower seed": "🌱🌻",
  Milk: "🥛",
  Egg: "🥚",
  Flour: "🌾",
  Sugar: "🧂",
  Honey: "🍯",
  Cocoa: "🍫",
  Strawberry: "🍓",
  Carrot: "🥕",
  Tomato: "🍅",
  Tulip: "🌷",
  Rose: "🌹",
  Sunflower: "🌻",
  Bouquet: "💐",
  Shell: "🐚",
  Porridge: "🥣",
  bed: "🛏️",
  sofa: "🛋️",
  table: "🍽️",
  night: "💡",
  closet: "🚪",
  seat1: "🪑",
  seat2: "🪑",
  seat3: "🪑",
  rug: "🧶",
  fern: "🪴",
  shelf: "📚",
  clock: "🕰️",
  hair: "💇🏻‍♀️",
  dye: "🎨",
  cut: "👖",
  dress: "👗",
  top: "👚",
  shoe: "👟",
  scarf:"🧣", hat: "🧶",
  glasses: "👓",
  bag: "👜",
  fabric: "🧵",
  pattern: "🌼",
};
export const pic = (k: string) =>
  pics[k] || (/seed|cutting|bulb/.test(k) ? "🌱" : "🍰");
export function swatch(part: string, i: number) {
  const colors: Record<string, string[]> = {
    dye: ["#64302a", "#332331", "#c27c32", "#793e67"],
    dress: ["#ed5550", "#3daba2", "#9660c6"],
    top: ["#fff9e5","#ffce56","#9fdef4","#efa1ca","#ab3653","#316457","#9877c5","#834539","#ddfaff","#e89632","#7a2140","#384990"],
    shoe: ["#9f4833","#29877d","#fd8eac","#44406d","#fff9ee","#ce3040","#684432","#59b1db","#723470","#2e7152","#e49834","#292235"],
    fabric: ["#df7774", "#237890", "#d067a2", "#e7972c"],
    scarf:["#c73e47","#dfa334","#fff6eb","#973569","#61cba4","#5aa4ca","#e99767","#9b4d2c","#a98cee","#2a6853","#f598bb","#303965"],
    hat:["","#f7bb62","#66af9c","#b82a4a","#fff5df","#ec9baa","#a9e1fe","#6f413e","#957aca","#386449","#ff9467","#364577"],
    bag: ["", "#ef994b", "#e95684"],
  };
  const c = colors[part]?.[i] || "#ec866d";
  if (!i && ["bag", "hat", "glasses", "pattern"].includes(part)) return "∅";
  if (part === "cut") return ["👗", "👖", "👗"][i];
  if (part === "hair")
    return (
      '<svg viewBox="0 0 80 64"><g fill="#64302a">' +
      (i === 1
        ? '<circle cx="18" cy="16" r="13"/><circle cx="62" cy="16" r="13"/>'
        : i === 2
          ? '<rect x="11" y="15" rx="14" width="58" height="44"/>'
          : '<path stroke="#64302a" stroke-width="13" stroke-linecap="round" d="M21 23L10 55M59 23L70 55"/>') +
      '<circle cx="40" cy="28" r="25"/><circle cx="40" cy="34" r="22" fill="#ffc998"/><path d="M15 32Q18 -7 53 9L66 32Q51 31 44 17Q37 27 15 32"/><circle cx="31" cy="35" r="3"/><circle cx="49" cy="35" r="3"/><path d="M36 42Q40 48 44 42" fill="none" stroke="#954032" stroke-width="3"/></g></svg>'
    );
  const shape: Record<string, string> = {
    dye: '<path d="M40 4 Q6 44 29 55Q48 65 57 46Q60 32 40 4Z"/>',
    dress:
      '<path d="M25 7L34 5Q40 19 46 5L55 7L50 26L68 53Q40 66 12 53L30 26Z"/><path stroke="white" d="M30 26H50"/>',
    top: '<path d="M10 23L29 7Q40 18 51 7L70 23L60 35L55 29V55H25V29L20 35Z"/>',
    shoe: '<path d="M14 17Q32 34 40 13Q49 32 68 36L70 49H11Z"/><path stroke="white" d="M12 45H69M40 25L51 20M43 32L54 27"/>',
    bag: '<rect x="12" y="20" width="56" height="36" rx="9"/><path d="M24 20Q40 -9 56 20M12 29Q40 45 68 29" fill="none"/>',
    scarf:'<path d="M14 12H66V28H52V58H36V28H14Z"/><path stroke="white" d="M14 22H66M36 50H52"/>',
    hat: '<ellipse cx="40" cy="40" rx="35" ry="10"/><path d="M17 38Q15 1 40 10Q65 1 63 38Z"/><path stroke="white" d="M17 30H63"/>',
    fabric: '<rect x="16" y="8" rx="6" width="48" height="48"/>',
  };
  return shape[part]
    ? '<svg viewBox="0 0 80 64" stroke="#803d32" stroke-width="3" stroke-linejoin="round" fill="' +
        c +
        '">' +
        shape[part] +
        "</svg>"
    : pic(part);
}
const towns: Record<Place, [string, string, string, string]> = {
  home: ["#dd685a", "#ffdda3", "🏠", "الراحة والطهي"],
  garden: ["#75ad60", "#ffdf8d", "🌱", "زراعة وحصاد"],
  orchard: ["#579d77", "#eac4cc", "🌻", "زهور للهدايا"],
  boutique: ["#cf6293", "#ffdeed", "👗", "تجربة وشراء"],
  decor: ["#d5904c", "#ffe5b8", "🛋️", "تأثيث المنزل"],
  studio: ["#916bb9", "#f3d9fe", "🧵", "صوف إلى أزياء"],
  craft: ["#ba705b", "#ffdeaa", "🎁", "طلبات زهور يومية"],
  cafe: ["#319486", "#ffdeae", "☕", "تحضير وبيع"],
  dessert: ["#ec7491", "#ffeacc", "🧁", "خبز وتزيين"],
  square:["#814a85","#ffe29f","🏮","الفوانيس وطلبات الجيران"],
  annex: ["#627abc", "#f5dcae", "🎨", "تدريب على الإيقاع"],
};
function facade(k: Place, c: string) {
  const awning = Array.from(
    { length: 11 },
    (_, j) =>
      '<path d="M' +
      (35 + j * 10) +
      ' 37h10v7q-5 10 -10 0Z" fill="' +
      (j % 2 ? c : "#fff8de") +
      '"/>',
  ).join("");
  const accents: Record<Place, string> = {
    home: '<path d="M37 39L65 8L93 39" fill="#ffae76"/><circle cx="65" cy="26" r="6" fill="#a0e6f6"/><path d="M111 17V5H123V17" fill="#aa6661"/><path d="M51 69h20m39 0h20" stroke="#639553" stroke-width="6"/>',
    cafe:
      awning +
      '<path d="M38 77H66M52 77V88M45 88H59M51 73V49" stroke-width="3"/><path d="M31 56Q50 32 71 56Z" fill="#f9be74"/>',
    dessert:
      awning +
      '<path d="M38 27Q40 4 60 12Q64 0 79 10Q100 -3 114 12Q138 6 142 27Q131 43 126 27Q114 16 110 31Q97 40 95 25Q79 37 64 25Q53 43 38 27" fill="#ffefea"/><circle cx="60" cy="10" r="7" fill="#df3d64"/>',
    boutique:
      awning +
      '<path d="M47 71V48H74V71ZM107 71V48H134V71Z" fill="#ffcde1"/><text x="60" y="67" text-anchor="middle" font-size="17" stroke="none">👗</text><text x="121" y="67" text-anchor="middle" font-size="18" stroke="none">👒</text>',
    decor:
      '<path d="M33 40L50 15H130L147 40L90 6Z" fill="#ffe696"/><path d="M40 78V45H74V78M106 78V45H140V78" fill="#ffc17e"/><text x="58" y="72" stroke="none" font-size="23" text-anchor="middle">🪑</text><text x="123" y="72" stroke="none" font-size="23" text-anchor="middle">🪴</text>',
    studio:
      '<path d="M34 39L55 6L76 39H34M104 39L125 6L146 39H104" fill="#ae89e3"/><circle cx="56" cy="29" r="7" fill="#fff5c8"/><circle cx="124" cy="29" r="7" fill="#fff5c8"/>',
    square:'<path fill="#ffd257" d="M50 62L90 14L130 62Z"/><circle cx="90" cy="63" r="15" fill="#f47162"/>',
    annex:
      '<path d="M34 79V44L57 23L80 44V79Z" fill="#eac893"/><path d="M45 48h24v20H45ZM57 48V68M45 58H69" fill="#bbdcff"/>',
    craft:
      '<path d="M55 16V80H63V16M117 16V80H125V16M42 40H138V48H42Z" fill="#ffe291"/><path d="M60 18Q24 6 48 4L60 18Q95 -8 82 13Z" fill="#f08868"/>',
    garden:
      '<path d="M39 78V62M49 78V62M59 78V62M121 78V62M131 78V62M141 78V62" stroke="#fff7df" stroke-width="6"/>',
    orchard:
      '<g fill="#ef7168">' +
      [9, 25, 15, 150, 162, 169]
        .map(
          (x, j) =>
            '<circle r="5" cx="' + x + '" cy="' + (31 + (j % 3) * 8) + '"/>',
        )
        .join("") +
      "</g>",
  };
  return accents[k];
}
export function destination(k: Place) {
  const [c, b, sign, detail] = towns[k];
  const flowers = k === "garden" || k === "orchard";
  return {
    detail,
    art: `<svg aria-hidden="true" viewBox="0 0 180 96"><rect width="180" height="96" fill="#a8dfe4"/><circle cx="145" cy="22" r="15" fill="#fff3b2"/><path d="M0 55Q50 8 110 55Q151 22 180 42V96H0" fill="#85bf87"/><ellipse cx="89" cy="89" rx="112" ry="33" fill="#bada78"/><path d="M57 96L86 72H100L123 96" fill="#ffe3ad"/><g stroke="#854e44" stroke-linejoin="round" stroke-width="2"><path d="M20 76V43M160 71V36" stroke-width="6"/><circle cx="20" cy="42" r="19" fill="#74ae57"/><circle cx="160" cy="39" r="19" fill="#7bbb67"/>
 ${flowers ? '<path d="M45 75V37Q90 -13 135 37V75" fill="none" stroke-width="7" stroke="#fff5d4"/><text x="90" y="63" font-size="43" stroke="none" text-anchor="middle">' + sign + "</text>" : '<rect x="42" y="34" width="96" height="46" rx="5" fill="' + b + '"/><path d="M34 39L50 16H130L146 39Z" fill="' + c + '"/><path d="M79 80V64Q90 45 101 64V80" fill="' + c + '"/><path d="M51 50H70V68H51ZM110 50H129V68H110Z" fill="#caf3ff"/><circle cx="90" cy="27" r="19" fill="#fff7d9"/><text x="90" y="35" font-size="23" stroke="none" text-anchor="middle">' + sign + "</text>"}
 ${facade(k, c)}</g><g font-size="18" text-anchor="middle">${[12, 32, 51, 130, 149, 170].map((x, j) => '<text x="' + x + '" y="' + (82 + (j % 3) * 5) + '">' + (flowers ? ["🌷", "🌻", "🌹"][j % 3] : "🌼") + "</text>").join("")}</g></svg>`,
  };
}
