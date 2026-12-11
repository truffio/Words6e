import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    "node_modules/",
    "dist/",
    "dist-*/",
    "public/data/",
    "test-results/",
    "playwright-report/",
    "docs/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  // The game runs in the browser.
  {
    files: ["src/**/*.ts"],
    languageOptions: { globals: globals.browser },
  },
  // Tools, tests, scripts and config files run in Node.
  {
    files: [
      "tests/**/*.ts",
      "tools/**/*.ts",
      "schemas/**/*.ts",
      "deploy/**/*.ts",
      "*.config.ts",
      "*.config.js",
    ],
    languageOptions: { globals: { ...globals.node } },
  },
  // The rules core has no DOM and does not depend on the screens.
  {
    files: ["src/core/**/*.ts"],
    languageOptions: { globals: {} },
    rules: {
      "no-restricted-globals": [
        "error",
        ...["window", "document", "navigator", "location", "localStorage", "performance"].map(
          (name) => ({ name, message: "src/core must not use the DOM (plan §3)." }),
        ),
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["**/game/**", "**/game"], message: "src/core must not import the UI." },
          ],
        },
      ],
    },
  },
  prettier,
]);
