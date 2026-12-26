const endpoint =
  "https://script.google.com/macros/s/AKfycbzrU3dRVN6Av2_neGZfrq7s-X2COd9iUR9Hc3ILlRQ7SuYbt8iz2ip1m624MtCveZNE/exec";
const key = "pw";
// The previous site's ls.get('pw') prepended sk_ and parsed JSON.
const legacyKey = "sk_" + key;

export function remembered(): string {
  try {
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) {
      const value = JSON.parse(legacy);
      return typeof value === "string" ? value : "";
    }
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function remember(pass: string) {
  try {
    if (pass) {
      // Retain the original format for returning visitors.
      if (localStorage.getItem(legacyKey) !== null)
        localStorage.setItem(legacyKey, JSON.stringify(pass));
      else localStorage.setItem(key, pass);
    } else {
      localStorage.removeItem(legacyKey);
      localStorage.removeItem(key);
    }
  } catch {
    console.warn("تعذّر تحديث خيار تذكّر كلمة السر على هذا الجهاز.");
  }
}

export async function valid(pass: string) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const aes = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode("corner-v1"),
      iterations: 300000,
      hash: "SHA-256",
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const response = await fetch(endpoint, { cache: "no-store" });
  if (!response.ok) throw new Error("تعذّر الاتصال");
  const rows = await response.json();
  const seen = new Set<string>();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (typeof row?.c !== "string" || seen.has(row.c)) continue;
    seen.add(row.c);
    try {
      const bytes = Uint8Array.from(atob(row.c), (c) => c.charCodeAt(0));
      const plain = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(0, 12) },
        aes,
        bytes.slice(12),
      );
      const post = JSON.parse(new TextDecoder().decode(plain));
      if (typeof post?.text === "string" && post.type) return true;
    } catch {
      // As in open_(), skip unreadable rows and continue checking the rest.
    }
  }
  // Legacy tryUnlock rejects only when any && ok === 0.
  return seen.size === 0;
}
