import { s, give } from "./state";
import { item } from "./arabic";
const letters = [
  [
    "جدّتكِ",
    "أصبح بيت الورد لكِ! وضعتُ في الظرف بذور فراولة وبصلتين من التوليب. اسقيها، واتركي لي أوّل قطعة من كيكتكِ.",
    "Berry seed",
  ],
  [
    "لوز",
    "تذكّرتكِ حين فتحت نافذتي على رائحة الخبز. أرسلت لكِ عسلًا ليحلو صباحكِ.",
    "Honey",
  ],
  [
    "بندق",
    "أتذكّرين حين كنّا نبحث عن أصداف عند البركة؟ مررتُ بها اليوم، وقطفتُ لكِ زهرة.",
    "Tulip",
  ],
  [
    "جدّتكِ",
    "البيت يكبر باللحظات الصغيرة. ضعي أصيصًا قرب النافذة وراقبي الشمس تدخل صباحًا.",
    "Sunflower seed",
  ],
  [
    "مشمش",
    "أجرّب وصفة للشوكولاتة هذا الأسبوع. احتفظتُ لكِ بقليل من الكاكاو، فماذا ستخبزين؟",
    "Cocoa",
  ],
  [
    "ليلى",
    "أودّ أن نزيّن مشغل الهدايا معًا. إليكِ وردة جورية لإكليلكِ الأول.",
    "Rose",
  ],
  [
    "نور",
    "أحبّ ألوان حديقتكِ! جرّبي زراعة الجزر بجانب الأزهار، فهو لذيذ في الكيك.",
    "Carrot seed",
  ],
];
export function letter() {
  const first = !s.done.mail;
  const [from, body, gift] =
    letters[first ? 0 : 1 + (Math.max(0, s.day - 2) % (letters.length - 1))];
  if (s.mailDay !== s.day) {
    s.mailDay = s.day;
    s.daily.mail = 1;
    s.daily.firstLetter = +first;
    if (!first) give(gift);
  }
  const index = s.daily.firstLetter ? letters[0] : [from, body, gift];
  return {
    from: s.daily.firstLetter? index[0] : "ليان سارة ندى ياسمين جود سلمى ريما تالا لانا حلا مريم ديمة لينا فرح شهد زينة رنا نور هبة كارين مايا ورد ريتا دانا لمى جنى ليلى روان ميرا رشا منى".split(" ")[(s.day+29)%31],
    body: index[1],
    gift: s.daily.firstLetter ? "3 بذور فراولة · 2 بصلة توليب" : item(index[2]),
  };
}
export function morning() {
  s.daily = {};
  s.day++;
  if(s.garden.mill)give("Flour");
  if(s.garden.hive)give("Honey");

  s.energy = 100;
  s.hunger = Math.max(0, s.hunger - 8);
  s.sleeping = false;
  s.time = 480;
}
