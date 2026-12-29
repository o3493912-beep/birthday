export const endpoint =
  "https://script.google.com/macros/s/AKfycbzrU3dRVN6Av2_neGZfrq7s-X2COd9iUR9Hc3ILlRQ7SuYbt8iz2ip1m624MtCveZNE/exec";
const key = "pw";
// The previous site's ls.get('pw') prepended sk_ and parsed JSON.
const legacyKey = "sk_" + key;

export function remembered(): string[] {
  const candidates = new Set<string>();
  try {
    const legacy = localStorage.getItem(legacyKey);
    if (legacy !== null) {
      const value = JSON.parse(legacy);
      if (typeof value === "string" && value) candidates.add(value);
    }
  } catch {
    // A malformed legacy value must not mask a valid newer entry.
  }
  try {
    const raw = localStorage.getItem(key);
    if (raw) candidates.add(raw);
  } catch {
    // Storage may be unavailable. Manual verification still works.
  }
  return [...candidates];
}

export function remember(pass: string) {
  try {
    if (pass) {
      // Retain the original format for returning visitors.
      if (localStorage.getItem(legacyKey) !== null) {
        localStorage.setItem(legacyKey, JSON.stringify(pass));
        localStorage.removeItem(key);
      } else localStorage.setItem(key, pass);
    } else {
      localStorage.removeItem(legacyKey);
      localStorage.removeItem(key);
    }
  } catch {
    console.warn("تعذّر تحديث خيار تذكّر كلمة السر على هذا الجهاز.");
  }
}

async function valid(pass: string, rows: Set<string>): Promise<boolean> {
  if (!pass) return false;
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
  for (const ciphertext of rows) {
    try {
      const bytes = Uint8Array.from(atob(ciphertext), (c) => c.charCodeAt(0));
      const plain = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.slice(0, 12) },
        aes,
        bytes.slice(12),
      );
      const post = JSON.parse(new TextDecoder().decode(plain));
      if (
        typeof post?.text === "string" &&
        typeof post.type === "string" &&
        post.type.trim()
      )
        return true;
    } catch {
      // As in open_(), skip unreadable rows and continue checking the rest.
    }
  }
  return false;
}

// A saved password is only a candidate. Require a newly authenticated record
// on every launch and never treat a missing data set as a first-time setup.
export async function verifiedPassword(
  candidates: string[],
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  const rows = new Set<string>();
  try {
    const response = await fetch(endpoint, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("تعذّر الاتصال");
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("استجابة غير صالحة");
    for (const row of data) {
      if (typeof row?.c === "string" && row.c.trim()) rows.add(row.c);
    }
    if (!rows.size) throw new Error("بيانات التحقّق غير متاحة");
  } finally {
    window.clearTimeout(timeout);
  }
  for (const pass of candidates) {
    if (await valid(pass, rows)) return pass;
  }
  return null;
}
