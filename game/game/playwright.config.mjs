import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  webServer: process.env.GAME_URL
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 5192 --strictPort",
        url: "http://127.0.0.1:5192/birthday/",
        reuseExistingServer: false,
        timeout: 30000,
      },
});
