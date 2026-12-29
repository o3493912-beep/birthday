import { connect } from "node:net";
import { connect as secure } from "node:tls";
import { once } from "node:events";
import { databaseTls } from "./db.mjs";

// PostgreSQL SSLRequest only. Never send a startup message, password or SQL.
const host = "aws-1-eu-west-1.pooler.supabase.com";
async function check() {
  const ssl = await databaseTls(host);
  const socket = connect({ host, port: 5432 });
  const timer = setTimeout(
    () => socket.destroy(Object.assign(new Error(), { code: "ETIMEDOUT" })),
    12000,
  );
  let tls;
  try {
    await once(socket, "connect");
    socket.write(Buffer.from("0000000804d2162f", "hex"));
    const [reply] = await once(socket, "data");
    if (reply.length !== 1 || reply[0] !== 83) throw Error("TLS unavailable");
    tls = secure({ ...ssl, socket, servername: host });
    await once(tls, "secureConnect");
    if (!tls.authorized) throw Error("Unverified peer");
    console.log(
      "Verified",
      host + ":5432",
      tls.getProtocol(),
      "issuer:",
      tls.getPeerCertificate().issuer.CN,
    );
    console.log(
      "CA source:",
      process.env.MLW_CA ? "MLW_CA" : "bundled Supabase CA",
    );
  } finally {
    clearTimeout(timer);
    tls?.destroy();
    socket.destroy();
  }
}
check().catch((error) => {
  console.error(
    error.safe
      ? error.message
      : "TLS verification failed: " +
          (error.code || "unexpected server response"),
  );
  process.exitCode = 1;
});
