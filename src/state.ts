import { layout, movable } from "./home";
import { places, type Place } from "./arabic";
export const stock: Record<string, number> = {
  Milk: 3,
  Flour: 2,
  Egg: 2,
  Sugar: 2,
  Cocoa: 4,
  Honey: 3,
  "Berry seed": 2,
  "Tulip bulb": 3,
  "Sunflower seed": 4,
  "Carrot seed": 3,
  "Tomato seed": 3,
  "Rose cutting": 5,
};
export const prices: Record<string, number> = {
  Wool: 12,
  Strawberry: 6,
  Tulip: 8,
  Bouquet: 14,
  Shell: 5,
  Sunflower: 10,
  Carrot: 8,
  Cupcake: 25,
  Cookies: 24,
  Donut: 28,
  Pastry: 32,
  "Carrot cake": 39,
  Tomato: 7,
  Rose: 12,
  Pancakes: 16,
  "Berry pancakes": 29,
  "Chocolate pancakes": 32,
  "Honey cake": 23,
  "Chocolate cake": 34,
  "Strawberry cake": 41,
};
export const jobs: [string, string, number, number][] = [
  ["mail", "اقرئي رسالة جدّتك", 1, 8],
  ["clear", "أزيلي الأعشاب من حوضين", 2, 12],
  ["food", "افتحي الثلاجة", 1, 6],
  ["decor", "زيّني بيتك", 1, 15],
  ["sell", "بيعي شيئًا من الحقيبة", 1, 8],
  ["harvest", "اجمعي أول محصول", 1, 10],
  ["cook", "حضّري طبقك الأول", 1, 12],
  ["bake", "اخبزي كيكة وزيّنيها", 1, 16],
];
export type Plot = { crop: string; water: number };
const counts = () => ({}) as Record<string, number>;
const initial = {
  version: 2,
  grants: undefined as
    Record<string, { before: number; after: number; ok: boolean }> | undefined,
  pantry: { meal0: 1, meal3: 1, meal6: 1 } as Record<string, number>,
  dirty: 0,
  storage: counts(),
  day: 1,
  energy: 100,
  hunger: 52,
  crystals: 0,
  sleeping: false,
  mailDay: 0,
  wallTone: 0,
  time: 480,
  money: 25,
  xp: 0,
  inside: false,
  place: "garden" as Place,
  x: 0,
  z: 4.8,
  facing: 0.15,
  look: counts(),
  owned: counts(),
  paints: counts(),
  annex: {} as typeof layout,
  items: { ...layout },
  style: 0,
  outfit: 0,
  lamp: true,
  done: counts(),
  daily: counts(),
  bag: counts(),
  fridge: { Milk: 2, Egg: 2, Flour: 2 } as Record<string, number>,
  plots: Array.from({ length: 4 }, (): Plot => ({ crop: "Weeds", water: 0 })),
  speed: 1,
  hints: true,
  business: counts(),
  garden: counts(),
  cafeName: "مقهى سما",
  recipes: {} as Record<string, boolean>,
  unlocked: {
    boutique: true,
    decor: true,
    annex: false,
    craft: false,
    studio: false,
    orchard: false,
    home: true,
    garden: true,
    cafe: false,
    dessert: false,
  },
  achievements: counts(),
  music: 0.4,
  effects: 0.65,
  quality: 2,
  wallpaper: 0,
  floor: 0,
};
export const milestones: [string, string, number, () => boolean][] = [
  ["grow", "أنامل خضراء", 10, () => s.done.harvest >= 2],
  ["cook", "طاهية ماهرة", 12, () => s.done.cook >= 3],
  ["cafe", "أوّل فنجان", 12, () => s.done.drinks > 0],
  ["dessert", "أوّل طلب حلوى", 15, () => s.done.desserts > 0],
  ["village", "صاحبة مشروعين", 20, () => s.unlocked.cafe && s.unlocked.dessert],
  ["house", "بيت الأحلام", 15, () => Object.keys(s.items).length >= 9],
  ["goals", "راعية المزرعة", 25, () => s.done.care >= 3],
];
const key = "my-little-world:1",
  backup = key + ":backup";
export let problem = "";
let previous = "",
  readonly = false;
type Save = typeof initial;
function decode(raw: string): Save {
  const data = JSON.parse(raw);
  if (data.version !== 1 && data.version !== 2)
    throw Error("إصدار الحفظ غير مدعوم");
  const d: Save = { ...initial, ...data, version: 2 };
  d.unlocked = { ...initial.unlocked, ...data.unlocked };
  if (data.hunger === undefined) d.hunger = 85;
  if (!data.pantry && d.bag?.Porridge > 0) {
    d.pantry = {
      ...initial.pantry,
      meal0: initial.pantry.meal0 + d.bag.Porridge,
    };
    d.bag.Porridge = 0;
  }
  if (data.version === 1) d.place = d.inside ? "home" : "garden";
  if (d.place === "boutique" || d.place === "decor") {
    d.place = "home";
    d.x = 0;
    d.z = 2.38;
  }
  if (!Object.hasOwn(places, d.place)) throw Error("مكان غير صالح");
  d.inside = d.place !== "garden";
  d.speed = 1;
  d.quality = 2;
  if (data.energy === undefined)
    d.energy = Math.min(100, Math.max(0, (1380 - d.time) / 9));
  if (data.mailDay === undefined && d.done?.mail) d.mailDay = d.day;
  if (d.time < 480) d.time = 1380;
  for (const k of [
    "dirty",
    "day",
    "energy",
    "hunger",
    "mailDay",
    "crystals",
    "wallTone",
    "time",
    "money",
    "xp",
    "x",
    "z",
    "facing",
    "music",
    "effects",
    "outfit",
    "style",
    "speed",
    "wallpaper",
    "floor",
    "quality",
  ] as const)
    if (!Number.isFinite(d[k])) throw Error("قيمة غير صالحة");
  for (const k of [
    "storage",
    "pantry",
    "bag",
    "done",
    "fridge",
    "daily",
    "garden",
    "business",
    "look",
    "owned",
    "paints",
    "achievements",
  ] as const)
    if (
      !d[k] ||
      typeof d[k] !== "object" ||
      Object.values(d[k]).some((n) => !Number.isFinite(n))
    )
      throw Error("بيانات ناقصة");
  if (
    Object.values(d.paints).some(
      (n) => !Number.isInteger(n) || n < 0 || n > 3,
    ) ||
    Object.entries(d.look).some(([k,n]) => !Number.isInteger(n) || n < 0 || n > (["top","shoe","hat","scarf"].includes(k)?11:3)) ||
    !d.recipes ||
    typeof d.recipes !== "object" ||
    !d.unlocked ||
    !d.unlocked[d.place] ||
    typeof d.cafeName !== "string" ||
    !Number.isSafeInteger(d.dirty) ||
    d.dirty < 0 ||
    Object.values(d.pantry).some((n) => !Number.isSafeInteger(n) || n < 0) ||
    d.money < 0 ||
    d.xp < 0 ||
    d.music < 0 ||
    d.music > 1 ||
    d.effects < 0 ||
    d.effects > 1 ||
    ![0, 1, 2].includes(d.style) ||
    ![0, 1, 2].includes(d.outfit)
  )
    throw Error("ملف غير صالح");
  if (
    !Array.isArray(d.plots) ||
    ![4, 6, 10].includes(d.plots.length) ||
    d.plots.some((p) => typeof p.crop !== "string" || !Number.isFinite(p.water))
  )
    throw Error("أحواض غير صالحة");
  if (
    !d.items ||
    !d.annex ||
    [...Object.entries(d.items), ...Object.entries(d.annex)].some(
      ([k, a]) =>
        !Object.hasOwn(movable, k) ||
        !Array.isArray(a) ||
        a.length !== 3 ||
        !a.every(Number.isFinite),
    )
  )
    throw Error("أثاث غير صالح");
  return d;
}
function load() {
  for (const id of [key, backup]) {
    try {
      const raw = localStorage.getItem(id);
      if (!raw) continue;
      const data = decode(raw);
      previous = raw;
      if (id === backup) problem = "استعدنا آخر نسخة احتياطية سليمة";
      return data;
    } catch (err) {
      console.warn(err);
      problem = "تعذّرت قراءة التقدّم. لن نستبدل الحفظ السابق.";
    }
  }
  readonly = !!problem;
  return initial;
}
export const s = load();
export function save() {
  if (readonly) return false;
  try {
    const stored = localStorage.getItem(key);
    if (stored && stored !== previous && stored.includes('"grants"')) {
      const posted = JSON.parse(stored).grants;
      if (
        posted &&
        Object.keys(posted).some((id) => !Object.hasOwn(s.grants ?? {}, id))
      ) {
        problem = "تغيّر الحفظ في تبويب آخر. أعيدي تحميل الصفحة قبل المتابعة.";
        return false;
      }
    }
    const raw = JSON.stringify(s);
    if (previous === raw && localStorage.getItem(key) === raw) return true;
    if (previous) localStorage.setItem(backup, previous);
    localStorage.setItem(key, raw);
    previous = raw;
    return true;
  } catch (e) {
    console.warn(e);
    problem = "تعذّر الحفظ. تحقّقي من مساحة التخزين في المتصفّح.";
    return false;
  }
}
export function give(item: string, n = 1) {
  s.bag[item] = (s.bag[item] || 0) + n;
}
export function spend(n: number) {
  if (!Number.isFinite(n) || n < 0 || s.money < n) return false;
  s.money -= n;
  return true;
}
export function earn(n: number) {
  s.money += n;
  s.xp += Math.ceil(n / 2);
}
export function record(id: string) {
  s.daily[id] = (s.daily[id] || 0) + 1;
  const n = (s.done[id] = (s.done[id] || 0) + 1);
  const goal = jobs.find((j) => j[0] === id);
  if (goal && goal[2] === n) {
    earn(goal[3]);
    return goal[3];
  }
  return 0;
}

export const level = () => 1 + Math.floor(s.xp / 25);
