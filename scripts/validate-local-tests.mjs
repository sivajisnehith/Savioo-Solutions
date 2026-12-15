import { spawnSync } from "node:child_process";
import { log } from "node:console";
import { existsSync } from "node:fs";
import process from "node:process";

// Only a checkout without any local test files can skip the private suites.
const files = ["tests", "vitest.config.ts", "playwright.config.ts"];
if (!files.some(existsSync)) {
  log("Local test suites are absent. Unit and browser tests skipped.");
  process.exit(0);
}

const missing = files.filter((file) => !existsSync(file));
if (missing.length) {
  throw new Error(`Incomplete local test setup. Missing ${missing.join(", ")}`);
}

for (const script of ["test", "test:e2e"]) {
  const result = spawnSync(process.execPath, ["--run", script], {
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
