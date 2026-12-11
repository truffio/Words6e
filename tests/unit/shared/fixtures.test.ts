import { existsSync, readFileSync } from "node:fs";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import type { RoomData, RoomsIndex } from "../../../src/shared/game-data";
import { boxContains, type Box, type RegionsFile } from "../../../src/shared/room";
import { validateRoomDir } from "../../../schemas/validate-rooms";
import {
  FIXTURE_PRODUCTION,
  KITCHEN,
  KITCHEN_EMPTY_POINT,
  fixtureBedroom,
  fixtureHallway,
  fixtureKitchen,
  regionsJson,
  roomData,
  roomJson,
  roomsIndex,
} from "../../fixtures/scenes";

const fixtures = join(import.meta.dirname, "../../fixtures");
const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(join(fixtures, path), "utf8")) as unknown;

const inside = (inner: Box, outer: Box): boolean =>
  inner.x >= outer.x &&
  inner.y >= outer.y &&
  inner.x + inner.w <= outer.x + outer.w &&
  inner.y + inner.h <= outer.y + outer.h;

describe("committed fixtures match scenes.ts (run `npm run fixtures` after changing it)", () => {
  it.each([
    ["rooms/fixture-kitchen", fixtureKitchen],
    ["rooms/fixture-bedroom", fixtureBedroom],
    ["orientation/fixture-hallway", fixtureHallway],
  ] as const)("%s room.json and regions.json", (dir, scene) => {
    expect(readJson(`${dir}/room.json`)).toEqual(roomJson(scene));
    expect(readJson(`${dir}/regions.json`)).toEqual(regionsJson(scene));
  });

  it.each(["test", "prod"] as const)("game-data/%s", (mode) => {
    const index = readJson(`game-data/${mode}/data/rooms.json`) as RoomsIndex;
    expect(index).toEqual(roomsIndex(mode));
    for (const room of index.rooms) {
      const scene = [fixtureKitchen, fixtureBedroom].find((s) => s.id === room.id)!;
      const data = readJson(`game-data/${mode}/data/rooms/${room.id}/room-data.json`);
      expect(data).toEqual(roomData(scene, mode));
      for (const file of [room.thumb, (data as RoomData).image.url]) {
        expect(existsSync(join(fixtures, `game-data/${mode}`, file))).toBe(true);
      }
    }
  });

  it("production.json", () => {
    expect(readJson("production.json")).toEqual(FIXTURE_PRODUCTION);
  });
});

describe("fixture-kitchen has the features tests rely on", () => {
  const regions = regionsJson(fixtureKitchen);
  const boxesOf = (word: string): Box[] =>
    regions.regions.filter((r) => r.word === word).map((r) => r.box);

  it("8 found words, 2 not found (rolling pin, colander) with bugs", () => {
    expect(new Set(regions.regions.map((r) => r.word)).size).toBe(8);
    expect(regions.notFound).toEqual([
      { word: "rolling-pin", bug: 9011 },
      { word: "colander", bug: 9012 },
    ]);
  });

  it("pot and oven lie inside stove; pot is not inside oven", () => {
    const [stove] = boxesOf("stove");
    expect(inside(boxesOf("pot")[0]!, stove!)).toBe(true);
    expect(inside(boxesOf("oven")[0]!, stove!)).toBe(true);
    const pot = KITCHEN.pot;
    expect(boxContains(KITCHEN.oven, pot.x + pot.w / 2, pot.y + pot.h / 2)).toBe(false);
  });

  it("chair has two regions; toaster is small; the empty point hits nothing", () => {
    expect(boxesOf("chair")).toHaveLength(2);
    const [toaster] = boxesOf("toaster");
    expect(toaster!.w * toaster!.h).toBeLessThan(64 * 64);
    for (const r of regions.regions) {
      expect(boxContains(r.box, KITCHEN_EMPTY_POINT.x, KITCHEN_EMPTY_POINT.y)).toBe(false);
    }
  });

  it("refrigerator accepts fridge", () => {
    expect(roomJson(fixtureKitchen).words[0]).toEqual({
      id: "refrigerator",
      display: "refrigerator",
      accepted: ["refrigerator", "fridge"],
    });
  });
});

describe("fixture game data", () => {
  it("tap areas contain their boxes and reach the minimum size", () => {
    const data = roomData(fixtureKitchen, "test");
    for (const r of data.regions) {
      expect(inside(r.box, r.tap)).toBe(true);
      expect(r.tap.w).toBeGreaterThanOrEqual(64);
      expect(r.tap.h).toBeGreaterThanOrEqual(64);
    }
  });

  it("test data shows missing words and bugs; prod data has no trace of them", () => {
    const test = roomData(fixtureKitchen, "test");
    expect(test.missing).toEqual(["rolling pin", "colander"]);
    expect(test.issue).toBe(9001);
    expect(test.notFound).toEqual([
      { word: "rolling-pin", display: "rolling pin", bug: 9011 },
      { word: "colander", display: "colander", bug: 9012 },
    ]);
    const prodText = readFileSync(
      join(fixtures, "game-data/prod/data/rooms/fixture-kitchen/room-data.json"),
      "utf8",
    );
    expect(prodText).not.toMatch(/rolling|colander|9011|9012|issue|notFound/);
    expect(JSON.parse(prodText)).toMatchObject({ missing: [] });
    expect(roomsIndex("prod").rooms.map((r) => r.id)).toEqual(["fixture-kitchen"]);
    expect(roomsIndex("prod").rooms[0]!.missingCount).toBe(0);
  });
});

describe("fixture photos", () => {
  it("kitchen and bedroom photos have the regions' size", async () => {
    for (const [file, regions] of [
      ["rooms/fixture-kitchen/photo.jpg", "rooms/fixture-kitchen/regions.json"],
      ["rooms/fixture-bedroom/photo.png", "rooms/fixture-bedroom/regions.json"],
    ] as const) {
      const meta = await sharp(join(fixtures, file)).metadata();
      const { photo } = readJson(regions) as RegionsFile;
      expect([meta.width, meta.height]).toEqual([photo.width, photo.height]);
    }
  });

  it("hallway photo.jpg is stored landscape with EXIF orientation 6, displayed portrait", async () => {
    const dir = join(fixtures, "orientation/fixture-hallway");
    const raw = await sharp(join(dir, "photo.jpg")).metadata();
    expect([raw.width, raw.height, raw.orientation]).toEqual([1200, 900, 6]);
    const upright = await sharp(join(dir, "upright.jpg")).metadata();
    expect([upright.width, upright.height, upright.orientation ?? 1]).toEqual([900, 1200, 1]);

    // After auto-orientation, the two images show the same picture.
    const a = await sharp(join(dir, "photo.jpg")).rotate().resize(90, 120).raw().toBuffer();
    const b = await sharp(join(dir, "upright.jpg")).resize(90, 120).raw().toBuffer();
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff += Math.abs(a[i]! - b[i]!);
    expect(diff / a.length).toBeLessThan(8);
  });
});

describe("validateRoomDir (validate:rooms)", () => {
  const temps: string[] = [];
  afterAll(async () => {
    await Promise.all(temps.map((t) => rm(t, { recursive: true, force: true })));
  });

  async function copyRoom(from: string, name: string): Promise<string> {
    const temp = await mkdtemp(join(tmpdir(), "words6e-"));
    temps.push(temp);
    const dir = join(temp, name);
    await cp(join(fixtures, from), dir, { recursive: true });
    return dir;
  }

  it("accepts the fixture rooms, including the rotated photo", async () => {
    expect(await validateRoomDir(join(fixtures, "rooms/fixture-kitchen"))).toEqual([]);
    expect(await validateRoomDir(join(fixtures, "orientation/fixture-hallway"))).toEqual([]);
  });

  it("reports a photo whose size does not match regions.json", async () => {
    const dir = await copyRoom("rooms/fixture-bedroom", "fixture-bedroom");
    await sharp(join(fixtures, "rooms/fixture-bedroom/photo.png"))
      .resize(600, 400)
      .toFile(join(dir, "photo.jpg"));
    await rm(join(dir, "photo.png"));
    expect(await validateRoomDir(dir)).toEqual([
      "regions.json: photo is 1200 × 800 but photo.jpg is 600 × 400 after EXIF orientation",
    ]);
  });

  it("reports a missing photo, a missing file and a wrong folder name", async () => {
    const dir = await copyRoom("rooms/fixture-bedroom", "bedroom");
    await rm(join(dir, "photo.png"));
    await writeFile(join(dir, "regions.json"), "{ not json");
    const errors = await validateRoomDir(dir);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/^regions\.json: invalid JSON/);
    expect(errors[1]).toBe("photo: no photo.<jpg|jpeg|png|webp> in the folder");
    await rm(join(dir, "regions.json"));
    await cp(join(fixtures, "rooms/fixture-bedroom/regions.json"), join(dir, "regions.json"));
    await cp(join(fixtures, "rooms/fixture-bedroom/photo.png"), join(dir, "photo.png"));
    expect(await validateRoomDir(dir)).toEqual([
      'room.json: id "fixture-bedroom" must equal the room\'s folder name "bedroom"',
    ]);
  });
});
