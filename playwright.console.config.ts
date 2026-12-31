// End-to-end tests in a real browser against a real, disposable backend:
// backend/tests/e2e_server.py recreates the vaani_e2e database on the *test* PostgreSQL
// server (docker compose in backend/), with fake telephony and no lead dispatcher.
//   npm run e2e            (needs: cd backend && docker compose up -d)
import { defineConfig } from "@playwright/test";
import { STAFF_FILE } from "./e2e/paths.ts";

const BASE_URL = "http://localhost:5173"; // "localhost": browsers keep Secure cookies on it

export default defineConfig({
  testDir: "e2e",
  testIgnore: ["**/owner-queue.spec.ts", "**/owner-list.spec.ts"], // need a backend with the call queue on
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    // The installed Edge locally; CI installs Chromium (npx playwright install chromium).
    channel: process.env.CI ? undefined : "msedge",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `uv run --frozen python -m tests.e2e_server "${STAFF_FILE}"`,
      cwd: process.env.VAANI_BACKEND_DIR ?? "../Vaani/backend",
      url: "http://127.0.0.1:8080/healthz",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev -- --host localhost --port 5173 --strictPort",
      url: BASE_URL,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
