import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import { configure } from "./setup.mjs";
import { credentials } from "../server/setup.mjs";
import { example } from "../tests/legacy.mjs";

export async function fixture() {
  const password = randomUUID();
  const otp = new TOTP({ secret: new Secret({ size: 20 }) });
  const owner = credentials("owner", "owner", password, otp.secret.base32);
  const config = configure(owner, password, otp.generate(), example);
  const props = { VISITS_CONFIG: JSON.stringify(config), SHEET_ID: "private" };
  const rows = [];
  const sheet = {
    getLastRow: () => rows.length,
    appendRow: (r) => rows.push(r),
    getRange: (r, c, n = 1) => ({
      getValues: () => rows.slice(r - 1, r - 1 + n),
      getValue: () => rows[r - 1][c - 1],
      setValues: (data) => {
        rows[r - 1] = data[0];
      },
      createTextFinder: (id) => ({
        matchEntireCell() {
          return this;
        },
        matchCase() {
          return this;
        },
        findNext() {
          const i = rows.findIndex((row) => row[0] === id);
          return i < 0 ? null : { getRow: () => i + 1 };
        },
      }),
    }),
  };
  const mac = (alg, data, key) =>
    Array.from(
      createHmac(alg, Buffer.from(key)).update(Buffer.from(data)).digest(),
    );
  const ctx = vm.createContext({
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (s) => ({ setMimeType: () => JSON.parse(s) }),
    },
    LockService: {
      getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => props[k],
        setProperty: (k, v) => (props[k] = v),
        setProperties: (v) => Object.assign(props, v),
        deleteProperty: (k) => delete props[k],
      }),
    },
    SpreadsheetApp: {
      openById: () => ({ getSheetByName: () => sheet }),
      flush() {},
    },
    Utilities: {
      getUuid: randomUUID,
      Charset: { UTF_8: "utf8" },
      DigestAlgorithm: { SHA_256: "sha256" },
      MacAlgorithm: { HMAC_SHA_1: "sha1" },
      base64Decode: (s) => Buffer.from(s, "base64"),
      computeDigest: (alg, v) => Array.from(createHash(alg).update(v).digest()),
      newBlob: (s) => ({ getBytes: () => Buffer.from(s) }),
      computeHmacSignature: mac,
      computeHmacSha256Signature: (v, k) => mac("sha256", v, k),
    },
  });
  vm.runInContext(
    await readFile(new URL("./Code.gs", import.meta.url), "utf8"),
    ctx,
  );
  return {
    password,
    otp,
    rows,
    props,
    get: ctx.doGet,
    post: (p) => ctx.doPost({ postData: { contents: JSON.stringify(p) } }),
  };
}
