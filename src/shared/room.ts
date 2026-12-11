/**
 * Room source format (contract, plan §3): the files committed under `rooms/<id>/`.
 *
 *   rooms/<id>/photo.<ext>   the original photo, as attached to the room issue
 *   rooms/<id>/room.json     RoomFile    (schemas/room.schema.json)
 *   rooms/<id>/regions.json  RegionsFile (schemas/regions.schema.json)
 *
 * Coordinates in regions.json are pixels of the ORIGINAL photo after its EXIF orientation
 * is applied (i.e. as a viewer displays it), origin top-left, x to the right, y down.
 *
 * This module has no dependencies and is safe to import from the browser.
 * Validation (Ajv + cross-checks) lives in `./validate-room.ts` (Node-side tools and tests).
 */

/** A word id: the slug of its display spelling (see `slugify`). Example: "rolling-pin". */
export type WordId = string;

/** One word of a room, as listed in the room issue. */
export interface RoomWord {
  /** Slug of `display`, unique in the room. */
  id: WordId;
  /** The spelling shown in prompts: always equal to `accepted[0]`. */
  display: string;
  /** Every accepted spelling, display first (`refrigerator / fridge` → ["refrigerator", "fridge"]). */
  accepted: string[];
}

/** `rooms/<id>/room.json` */
export interface RoomFile {
  /** Room id (slug), equal to the folder name. */
  id: string;
  /** Room name as written in the issue ("Kitchen"). */
  name: string;
  /** Number of the room's GitHub issue. */
  issue: number;
  /** Words in submission order (the order of the issue's word list). */
  words: RoomWord[];
}

/** Axis-aligned rectangle in pixels: top-left corner (x, y), width w, height h. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A point as a JSON pair [x, y] (used for outlines). */
export type PointPair = [number, number];

export type Confidence = "high" | "low";

/** Where a word's object is. A word may have several regions (two chairs, D-13). */
export interface Region {
  word: WordId;
  /** Bounding box in original-photo pixels (integers). */
  box: Box;
  /** Optional polygon (Option B, later): at least 3 points, inside the photo. */
  outline?: PointPair[];
  /** How sure the room session was; "low" regions deserve a look in the review view. */
  confidence?: Confidence;
}

/** A room word that could not be found in the photo. */
export interface NotFoundWord {
  word: WordId;
  /** Number of the bug issue reporting it; absent until the bug has been opened. */
  bug?: number;
}

/** `rooms/<id>/regions.json` */
export interface RegionsFile {
  /** Size of the photo after EXIF orientation. */
  photo: { width: number; height: number };
  regions: Region[];
  notFound: NotFoundWord[];
}

export const ROOMS_DIR = "rooms";
export const ROOM_FILE = "room.json";
export const REGIONS_FILE = "regions.json";
/** The photo is `photo.<ext>` with one of these extensions (lower case). */
export const PHOTO_BASENAME = "photo";
export const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

/** Pattern of room ids and word ids. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Slug of a display spelling or room name: lower case, accents removed,
 * every run of other characters replaced by one "-".
 * "Rolling pin" → "rolling-pin", "Crème brûlée" → "creme-brulee", "T-shirt" → "t-shirt".
 */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Canonical form of a spelling for comparisons (answers, duplicates):
 * trimmed, inner runs of white space collapsed to one space, lower case.
 */
export function normaliseSpelling(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

/** True if (x, y) lies inside the box, edges included. */
export function boxContains(box: Box, x: number, y: number): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}
