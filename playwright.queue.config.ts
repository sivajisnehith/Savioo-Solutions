// The owner app with the call queue switched on in the disposable backend (its test server
// reads E2E_CALL_QUEUE). Separate from playwright.console.config.ts, whose journeys expect
// a busy line to be refused: how it works while the queue is off.
//   npm run e2e:queue
import { defineConfig } from "@playwright/test";

process.env.E2E_CALL_QUEUE = "1";
const { default: base } = await import("./playwright.console.config.ts");

export default defineConfig(base, {
  testIgnore: [],
  testMatch: ["**/owner-list.spec.ts", "**/owner-queue.spec.ts"],
});
