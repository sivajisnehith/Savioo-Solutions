import js from "@eslint/js";
import hooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import ts from "./tools/lint/rules.js";
export default defineConfig(
  globalIgnores([
    ".*/**",
    "dist/**",
    "src/console/**",
    "e2e/**",
    "review/**",
    "test-results/**",
    "playwright-report/**",
  ]),
  js.configs.recommended,
  {
    files: ["public/theme.js"],
    languageOptions: {
      globals: {
        localStorage: "readonly",
        window: "readonly",
        document: "readonly",
      },
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [ts.configs.recommended],
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-eval": "error",
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-lines-per-function": [
        "error",
        { max: 50, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    plugins: { "react-hooks": hooks },
    rules: hooks.configs.flat.recommended.rules,
  },
  {
    files: ["src/config/**/*", "src/components/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["**/features/**", "**/app/**"] },
      ],
    },
  },
  {
    files: ["src/features/**/*"],
    rules: { "no-restricted-imports": ["error", { patterns: ["**/app/**"] }] },
  },
);
