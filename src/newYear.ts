// Local wall clock, independent of the accelerated game day.
export function newYear(
  available: () => boolean,
  greet: (line: string, party: boolean) => void,
) {
  const midnight = new Date(2027, 0, 1).getTime(),
    end = new Date(2027, 0, 2).getTime();
  let last = -1,
    counting = false,
    greeted = false;
  const clock = document.createElement("output");
  clock.id = "newYear";
  return () => {
    const now = Date.now(),
      second = Math.floor(now / 1000);
    if (second === last || greeted) return;
    last = second;
    if (now < midnight - 86400000 || now >= end) {
      clock.remove();
      return;
    }
    if (now < midnight) {
      counting = true;
      const left = Math.ceil((midnight - now) / 1000);
      clock.textContent =
        "🎆 " +
        [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
          .map((n) => String(n).padStart(2, "0"))
          .join(":");
      if (!clock.isConnected) document.getElementById("ui")!.append(clock);
      return;
    }
    clock.remove();
    if (document.hidden || !available()) return;
    greeted = true;
    const party = counting || now - midnight < 60000;
    greet(party ? "كل عام وانتي بخير" : "سنة سعيدة", party);
    if (!party) return;
    for (let i = 0; i < 7; i++) {
      const burst = document.createElement("div");
      burst.className = "skyBurst";
      burst.style.left = 15 + Math.random() * 70 + "%";
      burst.style.top = 14 + Math.random() * 37 + "%";
      document.body.append(burst);
      for (let j = 0; j < 24; j++) {
        const spark = document.createElement("i");
        spark.style.background = ["#fffaaa", "#ff7188", "#88fff3", "#ffe580"][
          i % 4
        ];
        burst.append(spark);
        const angle = (j * Math.PI) / 12,
          r = j % 2 ? 68 : 105;
        spark.animate(
          [
            { opacity: 1, transform: "translateY(0)" },
            {
              opacity: 0,
              transform:
                "translate(" +
                Math.cos(angle) * r +
                "px," +
                (Math.sin(angle) * r + 32) +
                "px)",
            },
          ],
          { duration: 1250, delay: i * 530, easing: "ease-out", fill: "both" },
        );
      }
      setTimeout(() => burst.remove(), 1500 + i * 530);
    }
  };
}
