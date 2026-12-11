/**
 * Regenerates every fixture under tests/fixtures/ from scenes.ts:
 *
 *   rooms/fixture-kitchen/    photo.jpg (1600 × 1200), room.json, regions.json
 *   rooms/fixture-bedroom/    photo.png (1200 × 800),  room.json, regions.json
 *   orientation/fixture-hallway/
 *                             photo.jpg   pixels stored 1200 × 900 with EXIF Orientation 6
 *                                         (displayed 900 × 1200 portrait)
 *                             upright.jpg the same picture stored upright, no EXIF orientation
 *                             room.json, regions.json (displayed coordinates)
 *   game-data/test/data/      rooms.json + rooms/<id>/{room-data.json, photo.webp, thumb.webp}
 *   game-data/prod/data/      the same for a prod build (kitchen only, no missing words)
 *   production.json           example production.json promoting the kitchen
 *
 * Usage: npm run fixtures            (images + JSON)
 *        npm run fixtures -- --json  (JSON only; images are left as committed)
 *
 * Image bytes may differ slightly between machines (font rendering); the JSON is exact and is
 * checked against scenes.ts by tests/unit/shared/fixtures.test.ts.
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  FIXTURE_GAME_ROOMS,
  FIXTURE_PRODUCTION,
  ROOM_SCENES,
  type Scene,
  type SiteModeName,
  fixtureHallway,
  regionsJson,
  roomData,
  roomJson,
  roomsIndex,
  sceneSvg,
} from "./scenes";

const here = dirname(fileURLToPath(import.meta.url));
const jsonOnly = process.argv.includes("--json");

async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

async function render(scene: Scene): Promise<Buffer> {
  return sharp(Buffer.from(sceneSvg(scene)))
    .png()
    .toBuffer();
}

async function writeRoom(scene: Scene, dir: string, photo: "jpg" | "png"): Promise<void> {
  await writeJson(join(dir, "room.json"), roomJson(scene));
  await writeJson(join(dir, "regions.json"), regionsJson(scene));
  if (jsonOnly) return;
  const png = await render(scene);
  const image = photo === "jpg" ? sharp(png).jpeg({ quality: 90 }) : sharp(png).png();
  await image.toFile(join(dir, `photo.${photo}`));
}

async function writeHallway(): Promise<void> {
  const dir = join(here, "orientation", fixtureHallway.id);
  await writeJson(join(dir, "room.json"), roomJson(fixtureHallway));
  await writeJson(join(dir, "regions.json"), regionsJson(fixtureHallway));
  if (jsonOnly) return;
  const png = await render(fixtureHallway);
  await sharp(png).jpeg({ quality: 90 }).toFile(join(dir, "upright.jpg"));
  // Orientation 6 = "rotate 90° clockwise to display": store the picture turned 90° the other way.
  await sharp(png)
    .rotate(270)
    .jpeg({ quality: 90 })
    .withMetadata({ orientation: 6 })
    .toFile(join(dir, "photo.jpg"));
}

async function writeGameData(mode: SiteModeName): Promise<void> {
  const root = join(here, "game-data", mode);
  if (!jsonOnly) await rm(root, { recursive: true, force: true });
  await writeJson(join(root, "data", "rooms.json"), roomsIndex(mode));
  for (const scene of FIXTURE_GAME_ROOMS[mode]) {
    const dir = join(root, "data", "rooms", scene.id);
    await writeJson(join(dir, "room-data.json"), roomData(scene, mode));
    if (jsonOnly) continue;
    const png = await render(scene);
    await sharp(png).webp({ quality: 85 }).toFile(join(dir, "photo.webp"));
    await sharp(png).resize({ width: 480 }).webp({ quality: 80 }).toFile(join(dir, "thumb.webp"));
  }
}

async function main(): Promise<void> {
  await writeRoom(ROOM_SCENES[0] as Scene, join(here, "rooms", "fixture-kitchen"), "jpg");
  await writeRoom(ROOM_SCENES[1] as Scene, join(here, "rooms", "fixture-bedroom"), "png");
  await writeHallway();
  await writeGameData("test");
  await writeGameData("prod");
  await writeJson(join(here, "production.json"), FIXTURE_PRODUCTION);
  console.log(`Fixtures written under ${here}${jsonOnly ? " (JSON only)" : ""}`);
}

await main();
