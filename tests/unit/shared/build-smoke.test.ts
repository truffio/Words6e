import { readFileSync, readdirSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";
import { afterAll, describe, expect, it } from "vitest";

// Smoke test: the app builds in both site modes, and each build carries its mode.
const root = resolve(import.meta.dirname, "../../..");
const temps: string[] = [];

afterAll(async () => {
  await Promise.all(temps.map((t) => rm(t, { recursive: true, force: true })));
});

async function buildIn(mode: "test" | "prod"): Promise<string> {
  const outDir = await mkdtemp(join(tmpdir(), `words6e-build-${mode}-`));
  temps.push(outDir);
  const previous = process.env.VITE_SITE_MODE;
  process.env.VITE_SITE_MODE = mode;
  try {
    await build({
      root,
      configFile: join(root, "vite.config.ts"),
      logLevel: "silent",
      build: { outDir, emptyOutDir: true },
    });
  } finally {
    if (previous === undefined) delete process.env.VITE_SITE_MODE;
    else process.env.VITE_SITE_MODE = previous;
  }
  return outDir;
}

describe("vite build", () => {
  it.each(["test", "prod"] as const)(
    "builds in %s mode with the mode marker",
    async (mode) => {
      const outDir = await buildIn(mode);
      const html = readFileSync(join(outDir, "index.html"), "utf8");
      expect(html).toContain(`<html data-site-mode="${mode}" lang="en">`);
      expect(html).toContain(`<meta name="words6e-site-mode" content="${mode}">`);
      const js = readdirSync(join(outDir, "assets")).filter((f) => f.endsWith(".js"));
      expect(js.length).toBeGreaterThan(0);
      const bundle = js.map((f) => readFileSync(join(outDir, "assets", f), "utf8")).join("\n");
      // The mode is compiled in: no run-time lookup of the environment is left.
      expect(bundle).not.toContain("import.meta.env");
    },
    60_000,
  );
});
