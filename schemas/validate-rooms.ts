/**
 * `npm run validate:rooms [-- <room folder or folder of rooms>…]`
 *
 * Checks every room folder against the schemas and validateRoom (src/shared/validate-room.ts),
 * plus the photo: exactly one `photo.<ext>`, readable, and its size after EXIF orientation equal
 * to regions.json's `photo`. Also validates production.json files. Without arguments it checks
 * `rooms/` (if present), `tests/fixtures/rooms/`, `tests/fixtures/orientation/`,
 * `production.json` (if present) and `tests/fixtures/production.json`.
 * Exits with status 1 when anything is invalid.
 *
 * `validateRoomDir` is exported for the room build and helpers (T04, T05).
 */
import { existsSync } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import {
  PHOTO_BASENAME,
  PHOTO_EXTENSIONS,
  REGIONS_FILE,
  ROOM_FILE,
  type RegionsFile,
} from "../src/shared/room";
import { validateProduction, validateRoom } from "../src/shared/validate-room";

async function readJson(path: string): Promise<{ value?: unknown; error?: string }> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    return { error: `${basename(path)}: file missing` };
  }
  try {
    return { value: JSON.parse(text) as unknown };
  } catch (e) {
    return { error: `${basename(path)}: invalid JSON (${(e as Error).message})` };
  }
}

/** The room's photo file names (`photo.jpg`…) found in `dir`. */
export async function findPhotos(dir: string): Promise<string[]> {
  const names = await readdir(dir);
  return names.filter((name) => {
    const dot = name.lastIndexOf(".");
    return (
      name.slice(0, dot) === PHOTO_BASENAME &&
      (PHOTO_EXTENSIONS as readonly string[]).includes(name.slice(dot + 1))
    );
  });
}

/** Size of an image as displayed, i.e. after its EXIF orientation (5–8 swap the sides). */
export async function orientedSize(path: string): Promise<{ width: number; height: number }> {
  const meta = await sharp(path).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  return (meta.orientation ?? 1) >= 5 ? { width: height, height: width } : { width, height };
}

/** Validates one room folder; returns human-readable errors (empty when valid). */
export async function validateRoomDir(dir: string): Promise<string[]> {
  const room = await readJson(join(dir, ROOM_FILE));
  const regions = await readJson(join(dir, REGIONS_FILE));
  const errors = [room.error, regions.error].filter((e): e is string => e !== undefined);
  if (errors.length === 0) {
    errors.push(...validateRoom(room.value, regions.value, { folder: basename(dir) }));
  }

  const photos = await findPhotos(dir);
  if (photos.length !== 1) {
    errors.push(
      photos.length === 0
        ? `photo: no ${PHOTO_BASENAME}.<${PHOTO_EXTENSIONS.join("|")}> in the folder`
        : `photo: several photos (${photos.join(", ")}); keep exactly one`,
    );
  } else if (regions.value !== undefined) {
    const photo = photos[0] as string;
    try {
      const size = await orientedSize(join(dir, photo));
      const expected = (regions.value as Partial<RegionsFile>).photo;
      if (expected && (expected.width !== size.width || expected.height !== size.height)) {
        errors.push(
          `${REGIONS_FILE}: photo is ${expected.width} × ${expected.height} but ${photo} is ${size.width} × ${size.height} after EXIF orientation`,
        );
      }
    } catch (e) {
      errors.push(`${photo}: cannot be read as an image (${(e as Error).message})`);
    }
  }
  return errors;
}

async function isRoomDir(dir: string): Promise<boolean> {
  return existsSync(join(dir, ROOM_FILE)) || existsSync(join(dir, REGIONS_FILE));
}

/** A room folder, or every room folder inside a folder of rooms. */
async function expand(path: string): Promise<string[]> {
  if (await isRoomDir(path)) return [path];
  const entries = await readdir(path);
  const dirs: string[] = [];
  for (const name of entries.sort()) {
    const full = join(path, name);
    if ((await stat(full)).isDirectory()) dirs.push(full);
  }
  return dirs;
}

async function main(args: string[]): Promise<number> {
  const cwd = process.cwd();
  const targets =
    args.length > 0
      ? args.map((a) => resolve(a))
      : ["rooms", "tests/fixtures/rooms", "tests/fixtures/orientation"]
          .map((p) => resolve(p))
          .filter((p) => existsSync(p));
  const productionFiles =
    args.length > 0
      ? []
      : ["production.json", "tests/fixtures/production.json"]
          .map((p) => resolve(p))
          .filter((p) => existsSync(p));

  let failures = 0;
  let checked = 0;
  for (const target of targets) {
    if (!existsSync(target)) {
      console.error(`✗ ${relative(cwd, target)}: no such folder`);
      failures++;
      continue;
    }
    for (const dir of await expand(target)) {
      checked++;
      const errors = await validateRoomDir(dir);
      const name = relative(cwd, dir).replaceAll("\\", "/");
      if (errors.length === 0) {
        console.log(`✓ ${name}`);
      } else {
        failures++;
        console.error(`✗ ${name}`);
        for (const error of errors) console.error(`    ${error}`);
      }
    }
  }
  for (const file of productionFiles) {
    checked++;
    const name = relative(cwd, file).replaceAll("\\", "/");
    const { value, error } = await readJson(file);
    const errors = error ? [error] : validateProduction(value);
    if (errors.length === 0) {
      console.log(`✓ ${name}`);
    } else {
      failures++;
      console.error(`✗ ${name}`);
      for (const e of errors) console.error(`    ${e}`);
    }
  }
  console.log(
    failures === 0 ? `All ${checked} checked: valid.` : `${failures} of ${checked} invalid.`,
  );
  return failures === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
