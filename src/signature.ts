import { s } from "./state";
import { button, modal } from "./ui";
import { fx } from "./audio";

// Each seat keeps its own challenge until the guest pays, even on reload.
export function signature(id: string, sweet: boolean) {
  const points = s.business[id] || 0;
  if (points)
    return (
      '<div class="finishScore">✨ لمستكِ الخاصة · <bdi dir="ltr">+' +
      points +
      " Coins</bdi> عند التسليم</div>"
    );
  return button(
    "biz:signature",
    sweet
      ? "🍓 زيّني طبق التقديم · حتى +12 Coins"
      : "☕ تحدّي الصبّ · حتى +12 Coins",
  );
}
export function challenge(
  id: string,
  sweet: boolean,
  serial: number,
  done: () => void,
) {
  if (s.business[id]) return;
  let round = 0,
    score = 0;
  const title = sweet ? "تزيين طبق الضيافة" : "فنّ صبّ القهوة";
  function render() {
    const index = (serial + round * 2) % 5;
    const plate =
      '<div class="icing">' +
      Array.from({ length: 5 }, (_, i) => {
        const angle = (i * 2 * Math.PI) / 5;
        const placed = Array.from(
          { length: round },
          (_, n) => (serial + n * 2) % 5,
        ).includes(i);
        return (
          '<button type="button" class="' +
          (placed ? "filled" : index === i ? "guide" : "") +
          '" style="left:' +
          (50 + 32 * Math.sin(angle)) +
          "%;top:" +
          (50 - 32 * Math.cos(angle)) +
          '%" aria-label="موضع ' +
          (i + 1) +
          '" ' +
          (placed ? "disabled" : "") +
          ">" +
          (placed ? "🍓" : index === i ? "✦" : "") +
          "</button>"
        );
      }).join("") +
      "</div>";
    modal(
      title,
      "shop",
      '<section class="skill"><p>' +
        (sweet
          ? "المسي الدائرة الذهبية لوضع الفراولة على الكريمة"
          : "أوقفي السكب داخل اللون الأخضر") +
        "</p><b>المحاولة " +
        (round + 1) +
          ' من 3 · <bdi dir="ltr">+' +
        score +
          " Coins</bdi></b>" +
        (sweet
          ? plate
          : '<div class="pitcher"><i></i></div><div class="gauge"><i></i></div><button class="action">أوقفي السكب</button>') +
        "</section>",
    );
    const root = document.querySelector<HTMLElement>(".skill")!;
    const width = 26 + (s.business.machine || 0) * 5;
    const left = 10 + (((serial + round * 3) * 13) % (80 - width));
    root.style.setProperty("--leftZone", left + "%");
    root.style.setProperty("--widthZone", width + "%");
    root.style.setProperty("--speed", 1.65 - round * 0.23 + "s");
    root.querySelectorAll("button").forEach(
      (b, i) =>
        (b.onclick = () => {
          if (!root.isConnected) return;
          let hit = i === index;
          if (!sweet) {
            const track = root.querySelector(".gauge")!.getBoundingClientRect();
            const marker = root
              .querySelector(".gauge i")!
              .getBoundingClientRect();
            const percent =
              ((marker.left + marker.width / 2 - track.left) / track.width) *
              100;
            hit = percent >= left && percent <= left + width;
          }
          fx(hit ? (sweet ? "place" : "pour") : "error");
          score += hit ? 4 : 1;
          if (++round === 3) {
            s.business[id] = score;
            done();
          } else render();
        }),
    );
  }
  render();
}
