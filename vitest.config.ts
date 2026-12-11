import { defineConfig } from "vitest/config";

// Unit and component tests. Default environment is Node; DOM tests opt in per file with
// `// @vitest-environment happy-dom` on the first line. End-to-end specs run with Playwright.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts", "src/**/*.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**", "dist/**"],
    environment: "node",
    testTimeout: 10_000,
  },
});
