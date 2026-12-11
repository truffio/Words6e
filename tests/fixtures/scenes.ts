/**
 * Fixture scenes: synthetic "photos" of simple labelled shapes, with their exact regions.
 * Single source for the images (rendered by make-fixtures.ts) and for room.json/regions.json,
 * so regions match the pictures exactly. Also derives the fixture game data (what the room build
 * should serve) for UI tests before the real build (T04) exists.
 *
 * Every number here is part of the fixture contract used by tests (tap positions, TP-xx).
 */
import type { GameRegion, RoomData, RoomsIndex } from "../../src/shared/game-data";
import type { ProductionFile } from "../../src/shared/production";
import type { Box, PointPair, Region, RegionsFile, RoomFile } from "../../src/shared/room";
import { slugify } from "../../src/shared/room";

export interface SceneWord {
  /** Spellings, display first. */
  accepted: string[];
  /** Regions (empty = not found). */
  regions: Omit<Region, "word">[];
  /** Bug number for a not-found word. */
  bug?: number;
}

export interface Scene {
  id: string;
  name: string;
  issue: number;
  width: number;
  height: number;
  /** Words in submission order. */
  words: SceneWord[];
  /** SVG body (drawn in order, on a width × height canvas). */
  svg: string;
}

const FONT = `font-family="DejaVu Sans, Verdana, Arial, sans-serif"`;

function label(text: string, x: number, y: number, size = 28, fill = "#111"): string {
  return `<text x="${x}" y="${y}" ${FONT} font-size="${size}" font-weight="bold" fill="${fill}" text-anchor="middle">${text}</text>`;
}

function rect(b: Box, fill: string, extra = ""): string {
  return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${fill}" stroke="#333" stroke-width="3" ${extra}/>`;
}

function polygon(points: PointPair[], fill: string): string {
  return `<polygon points="${points.map(([x, y]) => `${x},${y}`).join(" ")}" fill="${fill}" stroke="#222" stroke-width="3"/>`;
}

function centre(b: Box): [number, number] {
  return [b.x + b.w / 2, b.y + b.h / 2];
}

// ---------------------------------------------------------------------------------------------
// fixture-kitchen: 1600 × 1200 landscape
// ---------------------------------------------------------------------------------------------

export const KITCHEN = {
  refrigerator: { x: 60, y: 180, w: 300, h: 820 },
  cabinet: { x: 840, y: 120, w: 400, h: 240 },
  stove: { x: 420, y: 470, w: 360, h: 530 },
  oven: { x: 450, y: 680, w: 300, h: 280 },
  pot: { x: 480, y: 505, w: 160, h: 95 },
  sink: { x: 900, y: 520, w: 220, h: 110 },
  toaster: { x: 1170, y: 555, w: 60, h: 45 },
  chair1: { x: 1290, y: 700, w: 130, h: 380 },
  chair2: { x: 1440, y: 700, w: 130, h: 380 },
  /** Not a word: the counter the sink and toaster are on. */
  counter: { x: 820, y: 600, w: 440, h: 400 },
} satisfies Record<string, Box>;

/** A point on the floor, inside no region (for "tap on nothing"). */
export const KITCHEN_EMPTY_POINT = { x: 600, y: 1100 };

export const POT_OUTLINE: PointPair[] = [
  [480, 530],
  [500, 530],
  [500, 505],
  [620, 505],
  [620, 530],
  [640, 530],
  [640, 545],
  [620, 545],
  [620, 600],
  [500, 600],
  [500, 545],
  [480, 545],
];

function chairSvg(b: Box): string {
  const seatY = b.y + 200;
  return [
    rect({ x: b.x + 10, y: b.y, w: b.w - 20, h: 190 }, "#a0522d"),
    rect({ x: b.x, y: seatY, w: b.w, h: 30 }, "#8b4513"),
    rect({ x: b.x + 5, y: seatY + 30, w: 18, h: b.h - 230 }, "#8b4513"),
    rect({ x: b.x + b.w - 23, y: seatY + 30, w: 18, h: b.h - 230 }, "#8b4513"),
    label("chair", b.x + b.w / 2, b.y + 105, 26, "#fff"),
  ].join("\n");
}

function kitchenSvg(): string {
  const k = KITCHEN;
  const [fx] = centre(k.refrigerator);
  return [
    `<rect x="0" y="0" width="1600" height="1000" fill="#efe6d2"/>`,
    `<rect x="0" y="1000" width="1600" height="200" fill="#bfa98a"/>`,
    // refrigerator: freezer and fridge doors, handles
    rect(k.refrigerator, "#f4f7fa"),
    `<line x1="60" y1="420" x2="360" y2="420" stroke="#333" stroke-width="3"/>`,
    rect({ x: 320, y: 260, w: 14, h: 120 }, "#999"),
    rect({ x: 320, y: 460, w: 14, h: 200 }, "#999"),
    label("refrigerator", fx - 15, 620, 30),
    // upper cabinet with two doors
    rect(k.cabinet, "#c8a878"),
    `<line x1="1040" y1="120" x2="1040" y2="360" stroke="#333" stroke-width="3"/>`,
    label("cabinet", 1040, 250, 34),
    // stove: whole unit, cooktop line, burners, oven door, pot on top
    rect(k.stove, "#d0d4d8"),
    `<line x1="420" y1="600" x2="780" y2="600" stroke="#333" stroke-width="4"/>`,
    `<circle cx="700" cy="585" r="18" fill="#444"/>`,
    label("stove", 710, 650, 30),
    rect(k.oven, "#7d848c"),
    rect({ x: 490, y: 740, w: 220, h: 120 }, "#3b3f44"),
    label("oven", 600, 920, 34, "#fff"),
    polygon(POT_OUTLINE, "#555c66"),
    label("pot", 560, 570, 30, "#fff"),
    // counter (not a word) with sink and toaster on it
    rect(k.counter, "#e0d6c0"),
    rect({ x: 1000, y: 520, w: 20, h: 80 }, "#9aa0a6"),
    rect({ x: 1000, y: 520, w: 70, h: 18 }, "#9aa0a6"),
    rect({ x: 900, y: 600, w: 220, h: 30 }, "#b7c4cf"),
    label("sink", 1010, 680, 30),
    rect(k.toaster, "#c0392b"),
    label("toaster", 1200, 540, 20),
    chairSvg(k.chair1),
    chairSvg(k.chair2),
  ].join("\n");
}

export const fixtureKitchen: Scene = {
  id: "fixture-kitchen",
  name: "Fixture kitchen",
  issue: 9001,
  width: 1600,
  height: 1200,
  words: [
    {
      accepted: ["refrigerator", "fridge"],
      regions: [{ box: KITCHEN.refrigerator, confidence: "high" }],
    },
    { accepted: ["stove"], regions: [{ box: KITCHEN.stove, confidence: "high" }] },
    { accepted: ["oven"], regions: [{ box: KITCHEN.oven, confidence: "high" }] },
    {
      accepted: ["pot"],
      regions: [{ box: KITCHEN.pot, outline: POT_OUTLINE, confidence: "high" }],
    },
    { accepted: ["rolling pin"], regions: [], bug: 9011 },
    {
      accepted: ["chair"],
      regions: [
        { box: KITCHEN.chair1, confidence: "high" },
        { box: KITCHEN.chair2, confidence: "high" },
      ],
    },
    { accepted: ["toaster"], regions: [{ box: KITCHEN.toaster, confidence: "low" }] },
    { accepted: ["sink"], regions: [{ box: KITCHEN.sink }] },
    { accepted: ["colander"], regions: [], bug: 9012 },
    { accepted: ["cabinet"], regions: [{ box: KITCHEN.cabinet }] },
  ],
  svg: kitchenSvg(),
};

// ---------------------------------------------------------------------------------------------
// fixture-bedroom: 1200 × 800 landscape, 4 words, none missing
// ---------------------------------------------------------------------------------------------

export const BEDROOM = {
  bed: { x: 100, y: 420, w: 620, h: 300 },
  pillow: { x: 130, y: 440, w: 160, h: 80 },
  lamp: { x: 800, y: 300, w: 120, h: 260 },
  wardrobe: { x: 960, y: 80, w: 200, h: 640 },
} satisfies Record<string, Box>;

function bedroomSvg(): string {
  const b = BEDROOM;
  return [
    `<rect x="0" y="0" width="1200" height="720" fill="#dde6f0"/>`,
    `<rect x="0" y="720" width="1200" height="80" fill="#a58b6f"/>`,
    rect(b.bed, "#6c8ebf"),
    rect(b.pillow, "#ffffff"),
    label("pillow", 210, 490, 26),
    label("bed", 450, 620, 40, "#fff"),
    rect({ x: 840, y: 420, w: 40, h: 140 }, "#555"),
    polygon(
      [
        [800, 420],
        [920, 420],
        [890, 300],
        [830, 300],
      ],
      "#f1c40f",
    ),
    label("lamp", 860, 395, 26),
    rect(b.wardrobe, "#8e6e53"),
    `<line x1="1060" y1="80" x2="1060" y2="720" stroke="#333" stroke-width="3"/>`,
    label("wardrobe", 1060, 400, 30, "#fff"),
  ].join("\n");
}

export const fixtureBedroom: Scene = {
  id: "fixture-bedroom",
  name: "Fixture bedroom",
  issue: 9002,
  width: 1200,
  height: 800,
  words: [
    { accepted: ["bed"], regions: [{ box: BEDROOM.bed }] },
    { accepted: ["pillow"], regions: [{ box: BEDROOM.pillow }] },
    { accepted: ["lamp"], regions: [{ box: BEDROOM.lamp }] },
    { accepted: ["wardrobe", "closet"], regions: [{ box: BEDROOM.wardrobe }] },
  ],
  svg: bedroomSvg(),
};

// ---------------------------------------------------------------------------------------------
// fixture-hallway: 900 × 1200 PORTRAIT as displayed. Its photo.jpg stores the pixels rotated
// (1200 × 900) with EXIF Orientation 6, like a phone photo taken upright (for T04, T05 tests).
// ---------------------------------------------------------------------------------------------

export const HALLWAY = {
  door: { x: 300, y: 250, w: 300, h: 850 },
  coat: { x: 80, y: 350, w: 150, h: 400 },
  umbrella: { x: 690, y: 800, w: 110, h: 300 },
} satisfies Record<string, Box>;

function hallwaySvg(): string {
  const h = HALLWAY;
  return [
    `<rect x="0" y="0" width="900" height="1100" fill="#f3ead8"/>`,
    `<rect x="0" y="1100" width="900" height="100" fill="#9c8468"/>`,
    // an arrow pointing up, so a wrong orientation is obvious
    polygon(
      [
        [450, 40],
        [520, 140],
        [480, 140],
        [480, 220],
        [420, 220],
        [420, 140],
        [380, 140],
      ],
      "#2c3e50",
    ),
    label("UP", 450, 200, 28, "#fff"),
    rect(h.door, "#9b6b43"),
    `<circle cx="560" cy="700" r="14" fill="#e5c07b"/>`,
    label("door", 450, 680, 40, "#fff"),
    rect(h.coat, "#2e8b57"),
    label("coat", 155, 560, 30, "#fff"),
    rect(h.umbrella, "#8e44ad"),
    label("umbrella", 745, 960, 20, "#fff"),
  ].join("\n");
}

export const fixtureHallway: Scene = {
  id: "fixture-hallway",
  name: "Fixture hallway",
  issue: 9003,
  width: 900,
  height: 1200,
  words: [
    { accepted: ["door"], regions: [{ box: HALLWAY.door }] },
    { accepted: ["coat"], regions: [{ box: HALLWAY.coat }] },
    { accepted: ["umbrella"], regions: [{ box: HALLWAY.umbrella }] },
  ],
  svg: hallwaySvg(),
};

/** Rooms under tests/fixtures/rooms/ (the room-list fixtures), in issue order. */
export const ROOM_SCENES: Scene[] = [fixtureKitchen, fixtureBedroom];

// ---------------------------------------------------------------------------------------------
// Derived files
// ---------------------------------------------------------------------------------------------

export function sceneSvg(scene: Scene): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${scene.width}" height="${scene.height}" viewBox="0 0 ${scene.width} ${scene.height}">\n${scene.svg}\n</svg>\n`;
}

export function roomJson(scene: Scene): RoomFile {
  return {
    id: scene.id,
    name: scene.name,
    issue: scene.issue,
    words: scene.words.map((w) => ({
      id: slugify(w.accepted[0] ?? ""),
      display: w.accepted[0] ?? "",
      accepted: [...w.accepted],
    })),
  };
}

export function regionsJson(scene: Scene): RegionsFile {
  const regions: Region[] = [];
  const notFound: RegionsFile["notFound"] = [];
  for (const w of scene.words) {
    const word = slugify(w.accepted[0] ?? "");
    if (w.regions.length === 0) {
      notFound.push(w.bug === undefined ? { word } : { word, bug: w.bug });
    }
    for (const r of w.regions) regions.push({ word, ...r });
  }
  return { photo: { width: scene.width, height: scene.height }, regions, notFound };
}

// ---------------------------------------------------------------------------------------------
// Fixture game data: what `build:rooms` should serve for these rooms (approximation for UI
// tests until T04 lands: web image = original size, tap areas padded to FIXTURE_MIN_TAP).
// ---------------------------------------------------------------------------------------------

/** Minimum tap-area side used by the fixture game data (the real value is chosen by T04). */
export const FIXTURE_MIN_TAP = 64;

/** Pads a box to at least `min` × `min`, centred, clamped inside the image. */
export function padTap(box: Box, min: number, width: number, height: number): Box {
  const w = Math.min(Math.max(box.w, min), width);
  const h = Math.min(Math.max(box.h, min), height);
  const x = Math.min(Math.max(box.x - (w - box.w) / 2, 0), width - w);
  const y = Math.min(Math.max(box.y - (h - box.h) / 2, 0), height - h);
  return { x, y, w, h };
}

export type SiteModeName = "test" | "prod";

export function roomData(scene: Scene, mode: SiteModeName): RoomData {
  const room = roomJson(scene);
  const regions = regionsJson(scene);
  const foundIds = new Set(regions.regions.map((r) => r.word));
  const dir = `data/rooms/${scene.id}/`;
  const gameRegions: GameRegion[] = regions.regions.map((r) => ({
    word: r.word,
    box: { ...r.box },
    tap: padTap(r.box, FIXTURE_MIN_TAP, scene.width, scene.height),
    ...(r.outline ? { outline: r.outline.map(([x, y]) => [x, y] as PointPair) } : {}),
  }));
  const missingWords = room.words.filter((w) => !foundIds.has(w.id));
  const data: RoomData = {
    id: room.id,
    name: room.name,
    image: { url: `${dir}photo.webp`, width: scene.width, height: scene.height },
    words: room.words.filter((w) => foundIds.has(w.id)),
    regions: gameRegions,
    missing: mode === "test" ? missingWords.map((w) => w.display) : [],
  };
  if (mode === "test") {
    data.issue = room.issue;
    data.notFound = regions.notFound.map((n) => {
      const display = room.words.find((w) => w.id === n.word)?.display ?? n.word;
      return n.bug === undefined
        ? { word: n.word, display }
        : { word: n.word, display, bug: n.bug };
    });
  }
  return data;
}

/** Rooms per mode in the fixture game data: test lists both rooms, prod only the kitchen. */
export const FIXTURE_GAME_ROOMS: Record<SiteModeName, Scene[]> = {
  test: [fixtureKitchen, fixtureBedroom],
  prod: [fixtureKitchen],
};

export function roomsIndex(mode: SiteModeName): RoomsIndex {
  return {
    rooms: FIXTURE_GAME_ROOMS[mode].map((scene) => {
      const data = roomData(scene, mode);
      return {
        id: scene.id,
        name: scene.name,
        thumb: `data/rooms/${scene.id}/thumb.webp`,
        wordCount: data.words.length,
        missingCount: data.missing.length,
      };
    }),
  };
}

/** Example production.json promoting the kitchen (the commit is not a real one). */
export const FIXTURE_PRODUCTION: ProductionFile = {
  rooms: [
    { id: "fixture-kitchen", issue: 9001, commit: "0123456789abcdef0123456789abcdef01234567" },
  ],
};
