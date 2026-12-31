import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";

export const endpoint =
  "https://script.google.com/macros/s/AKfycbzrU3dRVN6Av2_neGZfrq7s-X2COd9iUR9Hc3ILlRQ7SuYbt8iz2ip1m624MtCveZNE/exec";
export const example = " اختبار 🌼 123 ";
export function encrypted(value, password = example) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(
    "aes-256-gcm",
    pbkdf2Sync(password, "corner-v1", 300000, 32, "sha256"),
    iv,
  );
  const bytes = Buffer.concat([
    iv,
    cipher.update(JSON.stringify(value)),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  return { c: bytes.toString("base64") };
}
export const rows = [
  null,
  {},
  { c: "invalid" },
  encrypted({ text: "test", type: "post" }),
];
export async function mockRows(page, data = rows, status = 200) {
  await page.route("https://script.google.com/**", (route) => {
    // Keep authenticated gameplay tests isolated from the production sheet.
    const req = route.request();
    if (
      req.url() !== endpoint &&
      req.method() === "POST" &&
      JSON.parse(req.postData()).action === "write"
    )
      return route.fulfill({
        json: { status: 200 },
        headers: { "access-control-allow-origin": "*" },
      });
    if (
      route.request().url() !== endpoint ||
      route.request().method() !== "GET"
    )
      return route.abort();
    return route.fulfill({
      status,
      json: data,
      headers: { "access-control-allow-origin": "*" },
    });
  });
}
export async function returning({ page }) {
  await mockRows(page);
  await page.addInitScript((password) => {
    localStorage.setItem("mlw-update-farm-v1", "1");
    if (!sessionStorage.seededPassword) {
      sessionStorage.seededPassword = "yes";
      localStorage.setItem("sk_pw", JSON.stringify(password));
    }
  }, example);
}
