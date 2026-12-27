import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  testDir: fileURLToPath(new URL("./tests/", import.meta.url)),
  testMatch: "**/*.spec.mjs",
  forbidOnly: !!process.env.CI,
  webServer: process.env.GAME_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 5192 --strictPort",
        cwd: projectRoot,
        url: "http://127.0.0.1:5192/birthday/",
        reuseExistingServer: false,
        timeout: 30000,
      },
});
