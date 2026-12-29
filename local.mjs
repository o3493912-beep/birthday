import { startPair } from "./pair.mjs";

export async function run(options) {
  const startup = startPair(options);
  const signals = ["SIGINT", "SIGTERM"];
  function detach() {
    for (const signal of signals) process.off(signal, shutdown);
  }
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    console.log("Stopping the game and dashboard…");
    const pair = await startup.catch(() => null);
    if (!pair) return;
    try {
      await pair.stop();
      console.log("Both servers stopped. Database connection closed.");
    } catch {
      console.error("Server shutdown failed.");
      process.exitCode = 1;
    } finally {
      detach();
    }
  }
  for (const signal of signals) process.on(signal, shutdown);
  const pair = await startup.catch((error) => {
    detach();
    throw error;
  });
  if (!stopping && pair.wifi)
    console.log(
      "Phone game:",
      pair.wifi.game + "/birthday/",
      "\nPhone visits:",
      pair.wifi.game + "/birthday/?me",
      "\nPhone dashboard:",
      pair.wifi.admin + "/",
    );
  if (!stopping)
    console.log(
      "Dashboard:",
      pair.admin,
      "\nGame:",
      pair.game,
      "\nUse this game address, not the standalone HTML file. Press Ctrl+C to stop both.",
    );
  return pair;
}
if (import.meta.main)
  run({
    cloud: process.argv[2] === "--cloud",
    wifi: process.argv.includes("--wifi"),
  }).catch((error) => {
    const code = /^[A-Z0-9_]{3,35}$/.test(error.code) ? error.code : "";
    console.error(
      "Startup failed.",
      error.safe
        ? error.message
        : "Check npm.cmd run db:check and npm.cmd run build. Both local services are stopped.",
      code,
    );
    process.exitCode = 1;
  });
