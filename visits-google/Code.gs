/** Standalone Apps Script. Private Script Properties: SHEET_ID, VISITS_CONFIG. */
function doGet() {
  return reply_({ status: 405 });
}

function reply_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function same_(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function hex_(bytes) {
  return bytes.map((b) => ("0" + (b & 255).toString(16)).slice(-2)).join("");
}

function digest_(s) {
  return hex_(
    Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      s,
      Utilities.Charset.UTF_8,
    ),
  );
}

function otp_(secret, step) {
  const bytes = [];
  for (let i = 0; i < 8; i++) {
    const v = step % 256;
    bytes.unshift(v > 127 ? v - 256 : v);
    step = Math.floor(step / 256);
  }
  const mac = Utilities.computeHmacSignature(
    Utilities.MacAlgorithm.HMAC_SHA_1,
    bytes,
    Utilities.base64Decode(secret),
  );
  const offset = mac[19] & 15;
  let value = mac[offset] & 127;
  for (let i = 1; i <= 3; i++) value = value * 256 + (mac[offset + i] & 255);
  return ("000000" + (value % 1000000)).slice(-6);
}

function login_(p, config, props, now) {
  const window = Math.floor(now / 60000);
  const failures = JSON.parse(props.getProperty("VISITS_FAILURES") || "{}");
  const attempts = failures.window === window ? failures.count : 0;
  if (attempts >= 8) return { status: 429 };
  const step = Math.floor(now / 30000);
  const last = Number(props.getProperty("VISITS_LAST_STEP") || 0);
  let matched = 0;
  if (
    p.name === "owner" &&
    typeof p.proof === "string" &&
    /^[a-f0-9]{64}$/.test(p.proof) &&
    same_(digest_(p.proof), config.verifier) &&
    typeof p.code === "string" &&
    /^\d{6}$/.test(p.code)
  ) {
    for (const n of [step - 1, step, step + 1]) {
      if (same_(otp_(config.otp, n), p.code) && n > last) matched = n;
    }
  }
  if (!matched) {
    props.setProperty(
      "VISITS_FAILURES",
      JSON.stringify({ window, count: attempts + 1 }),
    );
    return { status: 401 };
  }
  const token = digest_(
    Utilities.getUuid() + Utilities.getUuid() + config.sessionKey + now,
  );
  const expires = now + (p.trust === true ? 30 * 86400000 : 900000);
  props.setProperties({
    VISITS_LAST_STEP: String(matched),
    VISITS_SESSION: JSON.stringify({
      hash: digest_(token),
      expires,
      version: digest_(config.verifier),
    }),
  });
  return { status: 200, token, expires, wrapped: config.wrapped };
}

function sheet_(props) {
  const book = SpreadsheetApp.openById(props.getProperty("SHEET_ID"));
  const sheet = book.getSheetByName("Visits") || book.insertSheet("Visits");
  if (!sheet.getLastRow())
    sheet.appendRow(["Session", "Sequence", "Encrypted"]);
  return sheet;
}

function writeVisit_(p, config, props, now) {
  if (
    typeof p.id !== "string" ||
    !/^[a-f0-9]{32}$/.test(p.id) ||
    !Number.isSafeInteger(p.seq) ||
    p.seq < 1 ||
    !Number.isSafeInteger(p.at) ||
    Math.abs(p.at - now) > 600000 ||
    typeof p.c !== "string" ||
    !/^[A-Za-z0-9+/]{64,4096}={0,2}$/.test(p.c)
  )
    return { status: 400 };
  const value = [p.id, p.seq, p.at, p.c].join(".");
  const sig = Utilities.computeHmacSha256Signature(
    Utilities.newBlob(value).getBytes(),
    Utilities.base64Decode(config.writeKey),
  );
  if (!same_(hex_(sig), p.mac)) return { status: 403 };
  const sheet = sheet_(props);
  const last = sheet.getLastRow();
  const id = "s_" + p.id;
  const hit =
    last > 1 &&
    sheet
      .getRange(2, 1, last - 1, 1)
      .createTextFinder(id)
      .matchEntireCell(true)
      .matchCase(true)
      .findNext();
  const row = hit ? hit.getRow() : last + 1;
  if (hit && (Number(sheet.getRange(row, 2).getValue()) === -1 || Number(sheet.getRange(row, 2).getValue()) >= p.seq))
    return { status: 200 };
  sheet.getRange(row, 1, 1, 3).setValues([[id, p.seq, "c_" + p.c]]);
  SpreadsheetApp.flush();
  return { status: 200 };
}

function route_(p) {
  const props = PropertiesService.getScriptProperties();
  const config = JSON.parse(props.getProperty("VISITS_CONFIG") || "null");
  if (!config || !config.sessionKey || !props.getProperty("SHEET_ID"))
    return { status: 503 };
  const now = Date.now();
  if (p.action === "write") return writeVisit_(p, config, props, now);
  if (p.action === "login") return login_(p, config, props, now);
  const s = JSON.parse(props.getProperty("VISITS_SESSION") || "{}");
  if (
    typeof p.token !== "string" ||
    !/^[a-f0-9]{64}$/.test(p.token) ||
    !(s.expires > now) ||
    !same_(s.hash, digest_(p.token)) ||
    !same_(s.version, digest_(config.verifier))
  )
    return { status: 401 };
  if (p.action === "logout") {
    props.deleteProperty("VISITS_SESSION");
    return { status: 200 };
  }
  if (p.action !== "visits" && p.action !== "remove") return { status: 400 };
  const sheet = sheet_(props);
  const last = sheet.getLastRow();
  // Erase the ciphertext under the write lock. Block future beats for this id.
  if (p.action === "remove") {
    if (typeof p.id !== "string" || !/^[a-f0-9]{32}$/.test(p.id)) return {status:400};
    const id = "s_" + p.id;
    const hit = last > 1 && sheet.getRange(2,1,last-1,1).createTextFinder(id).matchEntireCell(true).matchCase(true).findNext();
    if (!hit) return {status:404};
    sheet.getRange(hit.getRow(),1,1,3).setValues([[id,-1,""]]);
    SpreadsheetApp.flush();
    return {status:200};
  }
  const n = Math.min(50, last - 1);
  const rows = n
    ? sheet
        .getRange(last - n + 1, 1, n, 3)
        .getValues().filter(r => r[2] !== "")
        .reverse()
        .map((r) => ({
          id: String(r[0]).slice(2),
          seq: r[1],
          c: String(r[2]).slice(2),
        }))
    : [];
  return { status: 200, now: new Date(now).toISOString(), rows };
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 6000) return reply_({ status: 400 });
    let p;
    try {
      p = JSON.parse(raw);
    } catch (_) {
      return reply_({ status: 400 });
    }
    if (!p || !["login", "visits", "logout", "write", "remove"].includes(p.action))
      return reply_({ status: 400 });
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return reply_({ status: 503 });
    try {
      return reply_(route_(p));
    } finally {
      lock.releaseLock();
    }
  } catch (_) {
    return reply_({ status: 503 });
  }
}
