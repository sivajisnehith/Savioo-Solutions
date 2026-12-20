import { copyFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { env } from "node:process";

const backend = env.VAANI_BACKEND_DIR || "../Vaani/backend";
const source = resolve(backend, "openapi.json");
const contract = JSON.parse(readFileSync(source, "utf8"));
if (!contract.paths?.["/api/v1/me"]?.get) {
  throw new Error("Expected Vaani's versioned OpenAPI contract");
}
copyFileSync(source, "src/console/api/openapi.json");
