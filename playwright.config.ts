import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4287";
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 4287 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
