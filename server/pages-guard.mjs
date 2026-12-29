import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

// Pin the reviewed public destination. Updating the deployment ID requires review.
const expected =
  "303a0bdb805e439b3ea16276d00ad7c6ee96414b2bc3ba79bd25d8f7356a81c5";
export function visitsURL(value) {
  if (!value || createHash("sha256").update(value).digest("hex") !== expected)
    throw Error(
      "Set VITE_VISITS_URL to the approved Google visits /exec URL. No fallback is allowed.",
    );
  return value;
}

export function policy(html, access, visits) {
  const scripts = Array.from(html.matchAll(/<script>([^]*?)<\/script>/g));
  if (
    scripts.length !== 1 ||
    !scripts[0][1].startsWith("window.addEventListener('error'")
  )
    throw Error("Review changed inline script before building Pages.");
  const hash = createHash("sha256")
    .update(scripts[0][1].replace(/\r\n?/g, "\n"))
    .digest("base64");
  const rules = [
    "default-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "script-src 'self' 'sha256-" + hash + "'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' data: blob:",
    "connect-src 'self' data: blob: " +
      access +
      " " +
      visits +
      " https://script.googleusercontent.com",
  ].join("; ");
  return html.replace(
    '<meta charset="utf-8">',
    '<meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="' +
      rules +
      '">',
  );
}

export async function checkPages(dir, visits) {
  let found = false;
  for (const entry of await readdir(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    const path = join(entry.parentPath, entry.name);
    const file = relative(dir, path).replaceAll("\\", "/");
    if (entry.isDirectory() && ["assets", "licenses"].includes(file)) continue;
    if (
      !entry.isFile() ||
      !/^(?:index\.html|assets\/[\w.-]+\.(?:js|css|woff2|mp3)|licenses\/[\w-]+\.txt)$/.test(
        file,
      )
    )
      throw Error("Unexpected file in Pages artifact.");
    const content = (await readFile(path)).toString("latin1");
    if (
      /postgres(?:ql)?:\/\/|sb_secret_|MLW_ADMIN_ACCOUNTS|DATABASE_URL|VISITS_CONFIG|visits-private-|SHEET_ID|-----BEGIN .*PRIVATE KEY-----|otpauth:\/\/|127\.0\.0\.1:5194|"(?:wrapped|writeKey|otp|sessionKey|verifier|secret)"\s*:\s*"[^"]+"/i.test(
        content,
      )
    )
      throw Error("Possible private configuration in Pages artifact.");
    if (
      file === "index.html" &&
      (!content.includes("Content-Security-Policy") ||
        !content.includes('src="/birthday/assets/'))
    )
      throw Error("Invalid Pages entry point.");
    if (file.endsWith(".js") && content.includes(visits)) found = true;
  }
  if (!found)
    throw Error("Approved visits endpoint missing from the game bundle.");
}
