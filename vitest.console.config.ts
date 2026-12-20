import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  test: {
    // MSW handles same-origin requests even when Amplify builds for production.
    env: { VITE_API_ORIGIN: "" },
    environment: "jsdom",
    setupFiles: ["./src/console/test/setup.ts"],
    include: ["src/console/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    testTimeout: 20000,
  },
});
