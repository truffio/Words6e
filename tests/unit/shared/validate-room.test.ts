import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { RegionsFile, RoomFile } from "../../../src/shared/room";
import { slugify, normaliseSpelling } from "../../../src/shared/room";
import {
  validateProduction,
  validateRegionsJson,
  validateRoom,
  validateRoomJson,
} from "../../../src/shared/validate-room";

const fixtures = join(import.meta.dirname, "../../fixtures");

function load<T>(path: string): T {
  return JSON.parse(readFileSync(join(fixtures, path), "utf8")) as T;
}

const kitchenRoom = (): RoomFile => load("rooms/fixture-kitchen/room.json");
const kitchenRegions = (): RegionsFile => load("rooms/fixture-kitchen/regions.json");

describe("fixture rooms", () => {
  it.each([
    ["rooms/fixture-kitchen", "fixture-kitchen"],
    ["rooms/fixture-bedroom", "fixture-bedroom"],
    ["orientation/fixture-hallway", "fixture-hallway"],
  ])("%s is valid", (dir, folder) => {
    const errors = validateRoom(load(`${dir}/room.json`), load(`${dir}/regions.json`), { folder });
    expect(errors).toEqual([]);
  });

  it("example production.json is valid", () => {
    expect(validateProduction(load("production.json"))).toEqual([]);
  });
});

describe("validateRoom rejects invalid rooms with a clear message", () => {
  it("missing display", () => {
    const room = kitchenRoom() as unknown as { words: Record<string, unknown>[] };
    delete room.words[1]!.display;
    expect(validateRoom(room, kitchenRegions())).toEqual([
      'room.json: words[1]: missing "display"',
    ]);
  });

  it("duplicate word ids", () => {
    const room = kitchenRoom();
    room.words.push({ id: "stove", display: "stove", accepted: ["stove"] });
    const errors = validateRoom(room, kitchenRegions());
    expect(errors).toEqual([
      'room.json: words[10] ("stove"): duplicate word id "stove" (also words[1])',
    ]);
  });

  it("box outside the photo", () => {
    const regions = kitchenRegions();
    regions.regions[0]!.box = { x: 1500, y: 100, w: 200, h: 100 };
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'regions.json: regions[0] ("refrigerator"): box {x: 1500, y: 100, w: 200, h: 100} goes outside the photo (1600 × 1200)',
    ]);
  });

  it("negative box coordinates (schema)", () => {
    const regions = kitchenRegions();
    regions.regions[0]!.box.x = -5;
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      "regions.json: regions[0].box.x: must be >= 0",
    ]);
  });

  it("outline point outside the photo", () => {
    const regions = kitchenRegions();
    const pot = regions.regions.find((r) => r.word === "pot")!;
    pot.outline![0] = [1700, 530];
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'regions.json: regions[3] ("pot"): outline[0] [1700, 530] is outside the photo (1600 × 1200)',
    ]);
  });

  it("region word not in room.json", () => {
    const regions = kitchenRegions();
    regions.regions.push({ word: "spoon", box: { x: 10, y: 10, w: 20, h: 20 } });
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'regions.json: regions[9] ("spoon"): word "spoon" is not in room.json',
    ]);
  });

  it("notFound word not in room.json", () => {
    const regions = kitchenRegions();
    regions.notFound.push({ word: "spoon" });
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'regions.json: notFound[2] ("spoon"): word "spoon" is not in room.json',
    ]);
  });

  it("word both found and not found", () => {
    const regions = kitchenRegions();
    regions.notFound.push({ word: "sink", bug: 77 });
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'regions.json: notFound[2] ("sink"): word "sink" is both found (it has a region) and in notFound',
    ]);
  });

  it("room word neither found nor not found", () => {
    const regions = kitchenRegions();
    regions.notFound = regions.notFound.filter((n) => n.word !== "colander");
    expect(validateRoom(kitchenRoom(), regions)).toEqual([
      'room.json: words[8] ("colander"): word "colander" is neither found (no region in regions.json) nor in notFound',
    ]);
  });

  it("display not the first accepted spelling", () => {
    const room = kitchenRoom();
    room.words[0]!.accepted = ["fridge", "refrigerator"];
    expect(validateRoom(room, kitchenRegions())).toEqual([
      'room.json: words[0] ("refrigerator"): display must be the first accepted spelling (accepted[0] is "fridge")',
    ]);
  });

  it("id that is not the slug of display", () => {
    const room = kitchenRoom();
    room.words[4]!.id = "rollingpin";
    const regions = kitchenRegions();
    regions.notFound[0]!.word = "rollingpin";
    expect(validateRoom(room, regions)).toEqual([
      'room.json: words[4] ("rolling pin"): id must be "rolling-pin" (slug of display), not "rollingpin"',
    ]);
  });

  it("spelling accepted for two words, and extra spaces", () => {
    const room = kitchenRoom();
    room.words[1]!.accepted.push("Fridge");
    room.words[2]!.accepted.push("big  oven");
    expect(validateRoom(room, kitchenRegions())).toEqual([
      'room.json: words[1] ("stove"): spelling "Fridge" is also accepted for word "refrigerator"',
      'room.json: words[2] ("oven"): spelling "big  oven" has extra spaces',
    ]);
  });

  it("room id different from its folder", () => {
    expect(validateRoom(kitchenRoom(), kitchenRegions(), { folder: "kitchen" })).toEqual([
      'room.json: id "fixture-kitchen" must equal the room\'s folder name "kitchen"',
    ]);
  });

  it("several schema problems at once, with paths", () => {
    const errors = validateRoom(
      { id: "Kitchen!", name: "", issue: 0, words: [], extra: true },
      {
        photo: { width: 10 },
        regions: [{ word: "x", box: { x: 0, y: 0, w: 0, h: 1 }, confidence: "maybe" }],
      },
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        'room.json: (top level): unknown property "extra"',
        "room.json: id: must be a slug (lower-case letters and digits, separated by single dashes)",
        "room.json: name: must not be empty",
        "room.json: issue: must be >= 1",
        "room.json: words: must NOT have fewer than 1 items",
        'regions.json: (top level): missing "notFound"',
        'regions.json: photo: missing "height"',
        "regions.json: regions[0].box.w: must be >= 1",
        "regions.json: regions[0].confidence: must be equal to one of the allowed values",
      ]),
    );
  });

  it("schema-only helpers", () => {
    expect(validateRoomJson(kitchenRoom())).toEqual([]);
    expect(validateRegionsJson(kitchenRegions())).toEqual([]);
    expect(validateRoomJson(null)).toEqual(["room.json: (top level): must be object"]);
  });
});

describe("validateProduction", () => {
  it("rejects bad commits and duplicate rooms", () => {
    const commit = "0123456789abcdef0123456789abcdef01234567";
    expect(validateProduction({ rooms: [{ id: "kitchen", issue: 40, commit: "abc" }] })).toEqual([
      "production.json: rooms[0].commit: must be a full 40-character commit SHA",
    ]);
    expect(
      validateProduction({
        rooms: [
          { id: "kitchen", issue: 40, commit },
          { id: "kitchen", issue: 40, commit },
        ],
      }),
    ).toEqual(['production.json: rooms[1]: room "kitchen" is listed twice']);
  });
});

describe("slugify and normaliseSpelling", () => {
  it.each([
    ["refrigerator", "refrigerator"],
    ["Rolling pin", "rolling-pin"],
    ["  tea   kettle ", "tea-kettle"],
    ["T-shirt", "t-shirt"],
    ["Crème brûlée", "creme-brulee"],
    ["chef's knife", "chef-s-knife"],
  ])("slugify(%j) = %j", (input, slug) => {
    expect(slugify(input)).toBe(slug);
  });

  it("normalises case and spaces", () => {
    expect(normaliseSpelling("  Fridge  ")).toBe("fridge");
    expect(normaliseSpelling("Rolling \t pin")).toBe("rolling pin");
  });
});
