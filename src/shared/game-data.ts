/**
 * Game data format (contract, plan §3): what the built site serves to the game.
 * Produced by the room build (`npm run build:rooms`, T04) into `public/data/` before
 * `vite build`, which copies it into `dist/data/`. Read by the screens and the rules core.
 *
 *   data/rooms.json                     RoomsIndex
 *   data/rooms/<id>/room-data.json      RoomData
 *   data/rooms/<id>/photo.webp          web image (about 2048 px on the long edge)
 *   data/rooms/<id>/thumb.webp          thumbnail for the room card
 *
 * All paths and URLs in this data are relative to the site root, without a leading slash
 * (resolve them against `import.meta.env.BASE_URL`).
 *
 * Coordinates (boxes, tap areas, outlines, tap points given to the core) are pixels of the
 * WEB image (`image.width` × `image.height`), origin top-left: the build has already applied
 * the EXIF orientation and scaled regions from original-photo pixels.
 *
 * Mode differences: in a prod build, `missingCount` is always 0, `missing` is always [], and
 * the test-only fields (`issue`, `notFound`) are absent, so production pages and data never
 * mention words that were not found or their bugs (TP-14, TP-22).
 */
import type { Box, PointPair, WordId } from "./room";

export type { Box, PointPair, WordId } from "./room";

/** The three activities (D-01). M1 has only "find". */
export type Activity = "find" | "identify" | "spell";

export const ACTIVITIES: readonly Activity[] = ["find", "identify", "spell"];

/** `data/rooms.json` */
export interface RoomsIndex {
  /** Rooms in the order they were added (by issue number). Empty when there are no rooms. */
  rooms: RoomSummary[];
}

/** One room card. */
export interface RoomSummary {
  id: string;
  name: string;
  /** URL of the thumbnail, relative to the site root. */
  thumb: string;
  /** Number of FOUND words (the words a round asks). */
  wordCount: number;
  /** Test: number of words not found (badge "⚠ 2 words not found"). Prod: always 0. */
  missingCount: number;
}

/** A word that can be asked: found in the photo. */
export interface GameWord {
  id: WordId;
  /** Spelling shown in prompts and reveals. */
  display: string;
  /** Every accepted spelling, display first (Recall and spell compares against all). */
  accepted: string[];
}

/** One region of a found word, in web-image pixels. */
export interface GameRegion {
  word: WordId;
  /** The object's box: used for highlights, outlines in the review view, reveal. */
  box: Box;
  /**
   * Tap area: the box padded by the build to the minimum tap size (small objects), clamped
   * to the image. Hit tests use `tap`, never `box`. Contains `box`.
   */
  tap: Box;
  /** Optional polygon around the object (Option B, later). */
  outline?: PointPair[];
}

/** Test only: a word that was not found, with its bug. */
export interface NotFoundInfo {
  word: WordId;
  display: string;
  /** Bug issue number, once the bug exists. */
  bug?: number;
}

/** `data/rooms/<id>/room-data.json` */
export interface RoomData {
  id: string;
  name: string;
  image: {
    /** URL of the web image, relative to the site root. */
    url: string;
    width: number;
    height: number;
  };
  /** Found words only, in submission order. Never contains a not-found word. */
  words: GameWord[];
  /** Regions of the found words; a word may have several; regions may overlap (pot in stove). */
  regions: GameRegion[];
  /** Test: display spellings of the words not found, in submission order. Prod: always []. */
  missing: string[];
  /** Test only: number of the room issue. */
  issue?: number;
  /** Test only: the words not found with their bug numbers (review view). */
  notFound?: NotFoundInfo[];
}

export const GAME_DATA_DIR = "data";
export const ROOMS_INDEX_FILE = "rooms.json";
export const ROOM_DATA_FILE = "room-data.json";

/** "data/rooms.json" */
export function roomsIndexPath(): string {
  return `${GAME_DATA_DIR}/${ROOMS_INDEX_FILE}`;
}

/** "data/rooms/<id>/" */
export function roomDataDir(roomId: string): string {
  return `${GAME_DATA_DIR}/rooms/${roomId}/`;
}

/** "data/rooms/<id>/room-data.json" */
export function roomDataPath(roomId: string): string {
  return `${roomDataDir(roomId)}${ROOM_DATA_FILE}`;
}
