import "./style.css";
import "./lock.css";
import { remember, remembered, verifiedPassword } from "./access";
import { showVisits } from "./visits";
import { sheets, sharing, recordVisit } from "./sheet-visits";

if (new URLSearchParams(location.search).has("me")) {
  showVisits();
} else if (sheets && new URLSearchParams(location.search).has("sharing")) {
  sharing();
} else {
  startGame();
}

function startGame() {
  const loading = document.getElementById("loading")!;
  const note = document.getElementById("load-note")!;
  const form = document.createElement("form");
  form.id = "lock";
  form.hidden = true;
  form.innerHTML = `
  <label for="pw">كلمة السر</label>
  <input id="pw" type="password" required autocomplete="current-password">
  <label><input type="checkbox" id="rem" checked> تذكّرني على هذا الجهاز</label>
  <button id="unlockBtn" type="submit">فتح</button>`;
  loading.append(form);
  const field = form.querySelector<HTMLInputElement>("#pw")!;
  const checkbox = form.querySelector<HTMLInputElement>("#rem")!;
  const button = form.querySelector("button")!;
  note.setAttribute("role", "status");

  function promptPassword(message = "") {
    note.textContent = message;
    form.hidden = false;
    button.disabled = field.disabled = checkbox.disabled = false;
  }

  async function unlock(candidates: string[], save: boolean, auto: boolean) {
    if (!candidates.length || button.disabled) return;
    button.disabled = field.disabled = checkbox.disabled = true;
    note.textContent = "جارٍ التحقّق…";
    let pass: string | null;
    try {
      pass = await verifiedPassword(candidates);
    } catch {
      promptPassword("تعذّر التحقّق. تأكّدي من الاتصال وحاولي مجددًا.");
      return;
    }
    if (!pass) {
      if (auto) remember("");
      promptPassword(auto ? "" : "كلمة السر غير صحيحة");
      field.select();
      return;
    }
    remember(save ? pass : "");
    field.value = "";
    form.remove();
    note.textContent = "نجهّز عالم سما…";
    try {
      await import("./game");
      if (sheets) void recordVisit(pass).catch(() => console.warn("تعذّر بدء سجل الزيارات."));
    } catch (error) {
      console.error(error);
      note.textContent = "تعذّر تشغيل اللعبة. أعيدي تحميل الصفحة.";
    }
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    if (field.value) void unlock([field.value], checkbox.checked, false);
  };
  const saved = remembered();
  if (saved.length) void unlock(saved, true, true);
  else promptPassword();
}
