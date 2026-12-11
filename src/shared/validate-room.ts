/**
 * Validation of room sources and production.json against the JSON Schemas in `schemas/`,
 * plus the cross-file rules a schema cannot express.
 *
 * For Node-side tools and tests (it uses Ajv, which compiles code at run time):
 * do not import it from the game.
 */
import { Ajv2020, type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import roomSchema from "../../schemas/room.schema.json" with { type: "json" };
import regionsSchema from "../../schemas/regions.schema.json" with { type: "json" };
import productionSchema from "../../schemas/production.schema.json" with { type: "json" };
import {
  type Box,
  type RegionsFile,
  type RoomFile,
  REGIONS_FILE,
  ROOM_FILE,
  normaliseSpelling,
  slugify,
} from "./room";
import { type ProductionFile, PRODUCTION_FILE } from "./production";

const ajv = new Ajv2020({ allErrors: true, strict: true });
const checkRoomSchema = ajv.compile<RoomFile>(roomSchema);
const checkRegionsSchema = ajv.compile<RegionsFile>(regionsSchema);
const checkProductionSchema = ajv.compile<ProductionFile>(productionSchema);

/** "/words/0/display" → "words[0].display" */
function readablePath(instancePath: string): string {
  if (instancePath === "") return "(top level)";
  return instancePath
    .slice(1)
    .split("/")
    .map((part) => part.replace(/~1/g, "/").replace(/~0/g, "~"))
    .reduce(
      (acc, part) => (/^\d+$/.test(part) ? `${acc}[${part}]` : acc ? `${acc}.${part}` : part),
      "",
    );
}

function describeSchemaError(file: string, error: ErrorObject): string {
  const where = readablePath(error.instancePath);
  const params = error.params as Record<string, unknown>;
  let what: string;
  switch (error.keyword) {
    case "required":
      what = `missing "${String(params.missingProperty)}"`;
      break;
    case "additionalProperties":
      what = `unknown property "${String(params.additionalProperty)}"`;
      break;
    case "pattern":
      what =
        params.pattern === "^[0-9a-f]{40}$"
          ? "must be a full 40-character commit SHA"
          : params.pattern === "\\S"
            ? "must not be blank"
            : "must be a slug (lower-case letters and digits, separated by single dashes)";
      break;
    case "minLength":
      what = "must not be empty";
      break;
    default:
      what = error.message ?? `fails "${error.keyword}"`;
  }
  return `${file}: ${where}: ${what}`;
}

function schemaErrors(file: string, check: ValidateFunction, data: unknown): string[] {
  if (check(data)) return [];
  return (check.errors ?? []).map((e) => describeSchemaError(file, e));
}

/** Schema check of a room.json value only. */
export function validateRoomJson(data: unknown): string[] {
  return schemaErrors(ROOM_FILE, checkRoomSchema, data);
}

/** Schema check of a regions.json value only. */
export function validateRegionsJson(data: unknown): string[] {
  return schemaErrors(REGIONS_FILE, checkRegionsSchema, data);
}

function boxText(b: Box): string {
  return `{x: ${b.x}, y: ${b.y}, w: ${b.w}, h: ${b.h}}`;
}

export interface ValidateRoomOptions {
  /** Name of the room's folder; when given, room.json's id must equal it. */
  folder?: string;
}

/**
 * Validates a room's `room.json` and `regions.json` (parsed JSON values).
 * Returns human-readable errors, each starting with the file name; empty when valid.
 *
 * Cross-checks, after both files pass their schema:
 * - word ids are unique and each is the slug of its display spelling;
 * - display is the first accepted spelling; spellings have no extra spaces and are not
 *   accepted for two different words;
 * - every region and notFound word exists in room.json;
 * - no word is both found (has a region) and not found; no word is listed twice in notFound;
 * - every room word is either found or not found;
 * - every box and outline point lies inside the photo.
 */
export function validateRoom(
  roomJson: unknown,
  regionsJson: unknown,
  options: ValidateRoomOptions = {},
): string[] {
  const errors = [...validateRoomJson(roomJson), ...validateRegionsJson(regionsJson)];
  if (errors.length > 0) return errors;
  const room = roomJson as RoomFile;
  const regions = regionsJson as RegionsFile;

  // room.json
  if (options.folder !== undefined && room.id !== options.folder) {
    errors.push(
      `${ROOM_FILE}: id "${room.id}" must equal the room's folder name "${options.folder}"`,
    );
  }
  const wordIndex = new Map<string, number>();
  const spellingOwner = new Map<string, string>();
  room.words.forEach((word, i) => {
    const label = `${ROOM_FILE}: words[${i}] ("${word.display}")`;
    const previous = wordIndex.get(word.id);
    if (previous !== undefined) {
      errors.push(`${label}: duplicate word id "${word.id}" (also words[${previous}])`);
      return;
    }
    wordIndex.set(word.id, i);
    if (word.id !== slugify(word.display)) {
      errors.push(
        `${label}: id must be "${slugify(word.display)}" (slug of display), not "${word.id}"`,
      );
    }
    if (word.accepted[0] !== word.display) {
      errors.push(
        `${label}: display must be the first accepted spelling (accepted[0] is "${word.accepted[0]}")`,
      );
    }
    for (const spelling of word.accepted) {
      if (spelling !== spelling.trim().replace(/\s+/g, " ")) {
        errors.push(`${label}: spelling "${spelling}" has extra spaces`);
      }
      const key = normaliseSpelling(spelling);
      const owner = spellingOwner.get(key);
      if (owner === undefined) {
        spellingOwner.set(key, word.id);
      } else if (owner === word.id) {
        errors.push(`${label}: spelling "${spelling}" is listed twice`);
      } else {
        errors.push(`${label}: spelling "${spelling}" is also accepted for word "${owner}"`);
      }
    }
  });

  // regions.json
  const { width, height } = regions.photo;
  const found = new Set<string>();
  regions.regions.forEach((region, i) => {
    const label = `${REGIONS_FILE}: regions[${i}] ("${region.word}")`;
    if (!wordIndex.has(region.word)) {
      errors.push(`${label}: word "${region.word}" is not in ${ROOM_FILE}`);
    }
    found.add(region.word);
    const b = region.box;
    if (b.x + b.w > width || b.y + b.h > height) {
      errors.push(`${label}: box ${boxText(b)} goes outside the photo (${width} × ${height})`);
    }
    region.outline?.forEach(([x, y], j) => {
      if (x > width || y > height) {
        errors.push(
          `${label}: outline[${j}] [${x}, ${y}] is outside the photo (${width} × ${height})`,
        );
      }
    });
  });
  const notFound = new Set<string>();
  regions.notFound.forEach((entry, i) => {
    const label = `${REGIONS_FILE}: notFound[${i}] ("${entry.word}")`;
    if (!wordIndex.has(entry.word)) {
      errors.push(`${label}: word "${entry.word}" is not in ${ROOM_FILE}`);
    }
    if (notFound.has(entry.word)) {
      errors.push(`${label}: word "${entry.word}" is listed twice in notFound`);
    }
    if (found.has(entry.word)) {
      errors.push(`${label}: word "${entry.word}" is both found (it has a region) and in notFound`);
    }
    notFound.add(entry.word);
  });
  room.words.forEach((word, i) => {
    if (!found.has(word.id) && !notFound.has(word.id)) {
      errors.push(
        `${ROOM_FILE}: words[${i}] ("${word.display}"): word "${word.id}" is neither found (no region in ${REGIONS_FILE}) nor in notFound`,
      );
    }
  });
  return errors;
}

/** Validates a parsed production.json: schema, and each room listed once. */
export function validateProduction(data: unknown): string[] {
  const errors = schemaErrors(PRODUCTION_FILE, checkProductionSchema, data);
  if (errors.length > 0) return errors;
  const seen = new Set<string>();
  (data as ProductionFile).rooms.forEach((room, i) => {
    if (seen.has(room.id))
      errors.push(`${PRODUCTION_FILE}: rooms[${i}]: room "${room.id}" is listed twice`);
    seen.add(room.id);
  });
  return errors;
}
