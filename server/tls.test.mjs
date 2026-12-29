import test from "node:test";
import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import { Client } from "pg";
import { databaseTls } from "./db.mjs";

const host = "aws-1-eu-west-1.pooler.supabase.com";
test("pg retains verified TLS and Supabase trust on the intended hosts", async () => {
  const ssl = await databaseTls(host, "");
  const client = new Client({
    connectionString: "postgresql://unused@" + host + ":5432/postgres",
    ssl,
  });
  assert.equal(client.host, host);
  assert.equal(client.ssl.rejectUnauthorized, true);
  const ca = new X509Certificate(client.ssl.ca[0]);
  assert.equal(
    ca.fingerprint256,
    "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
  );
  assert.deepEqual(
    await databaseTls("db.xflwtqkckavcadeddgyq.supabase.co", ""),
    ssl,
  );
  assert.deepEqual(await databaseTls(host + ".invalid", ""), {
    rejectUnauthorized: true,
  });
});
test("MLW_CA overrides and fails closed on missing or invalid files", async () => {
  const ca = new URL("./prod-ca-2021.crt", import.meta.url);
  assert.deepEqual(
    await databaseTls("example.org", ca),
    await databaseTls(host, ""),
  );
  for (const file of ["./missing.pem", "./db.mjs"])
    await assert.rejects(
      databaseTls(host, new URL(file, import.meta.url)),
      /MLW_CA/,
    );
});
