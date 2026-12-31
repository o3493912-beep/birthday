import { s, give } from "./state";
import { item } from "./arabic";
import { pic } from "./cards";
import { guestName } from "./vendorInterior";
import { modal, button as btn, toast, closeMenu } from "./ui";
import { fx } from "./audio";

const gifts = [
  "Tulip",
  "Strawberry",
  "Carrot",
  "Rose",
  "Cookies",
  "Sunflower",
  "Tomato",
  "Cupcake",
];
export const bond = (n: number) => "friend" + (n % 8);
export function befriend(n: number) {
  const key = bond(n);
  const hearts = (s.business[key] = (s.business[key] || 0) + 1);
  if (hearts !== 3) return false;
  s.crystals++;
  s.done.friends = (s.done.friends || 0) + 1;
  return true;
}
export function neighbor(n: number, offer: boolean) {
  if (![0, 3, 6].some((i) => (s.day + i) % 8 === n)) return;
  const gift = gifts[n],
    id = bond(n),
    hearts = s.business[id] || 0;
  if (offer && !s.daily[id] && s.bag[gift] > 0) {
    give(gift, -1);
    s.daily[id] = 1;
    const newFriend = befriend(n);
    s.xp += 3;
    const seed = ["Berry seed", "Carrot seed", "Tomato seed", "Rose cutting"][
      (n + s.day) % 4
    ];
    give(seed, 2);
    fx("reward");
    closeMenu();
    toast(
      guestName(n) +
        " · شكرًا يا سما! " +
        item(seed) +
        " × 2" +
        (newFriend ? " · 💎 +1" : ""),
    );
    return;
  }
  modal(
    guestName(n),
    "face",
    '<section class="friends"><b>' +
      ("♥".repeat(Math.min(3, hearts)) + "♡".repeat(Math.max(0, 3 - hearts))) +
      "</b><p>" +
      (s.daily[id]
        ? "زرعنا بذور صداقتنا اليوم!"
        : "يا سما، أحبّ " + item(gift) + "! أحضرتُ لكِ بذورًا من حديقتي.") +
      "</p>" +
      btn(
        "pal:" + n + ":gift",
        "أهدي " + pic(gift) + " " + item(gift) + " × 1",
        !!s.daily[id] || !s.bag[gift],
      ) +
      "<p>ثلاثة قلوب تمنحكِ جوهرة وإكرامية دائمة من هذا الصديق.</p></section>" +
      btn("map", "الخريطة"),
  );
}
