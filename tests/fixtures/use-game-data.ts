/**
 * `npm run fixtures:data -- test|prod`
 *
 * Copies the fixture game data (tests/fixtures/game-data/<mode>/data) into public/data, where
 * `npm run dev` and `vite build` pick it up, so screens can be developed and tested before the
 * real room build (T04) exists. public/data is generated and git-ignored; this replaces it.
 */
import { cp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const mode = process.argv[2] ?? "test";
if (mode !== "test" && mode !== "prod") {
  console.error(`Usage: npm run fixtures:data -- test|prod (got "${mode}")`);
  process.exit(1);
}
const here = dirname(fileURLToPath(import.meta.url));
const from = join(here, "game-data", mode, "data");
const to = resolve(here, "../../public/data");
await rm(to, { recursive: true, force: true });
await cp(from, to, { recursive: true });
console.log(`Fixture game data (${mode}) copied to public/data`);
