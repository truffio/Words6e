/**
 * Game routes and links (contract). Routes live in the URL hash so the static server needs
 * no fallback rules; the optional round seed lives in the query string (test builds only).
 *
 *   #/                                 home      room list
 *   #/room/<id>                        activity  choose an activity (M1: goes straight to find)
 *   #/room/<id>/<activity>             play      a round: activity = find | identify | spell
 *   #/room/<id>/<activity>/summary     summary   round summary
 *   #/room/<id>/review                 review    review view (test site only; home on prod)
 *
 *   https://testwords6e.parjupiter.cloud/?seed=1#/room/fixture-kitchen/find
 *
 * Anything unknown parses as home. Pure functions: safe in the browser and in Node tools
 * (links in GitHub status comments are built with `roomUrl` and `reviewUrl`).
 */
import { type Activity, ACTIVITIES } from "./game-data";
import { type SiteMode, siteOrigin } from "./site-mode";

export type ScreenId = "home" | "activity" | "play" | "review" | "summary";

export const SCREEN_IDS: readonly ScreenId[] = ["home", "activity", "play", "review", "summary"];

export type Route =
  | { screen: "home" }
  | { screen: "activity"; roomId: string }
  | { screen: "play"; roomId: string; activity: Activity }
  | { screen: "summary"; roomId: string; activity: Activity }
  | { screen: "review"; roomId: string };

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isActivity(value: string | undefined): value is Activity {
  return (ACTIVITIES as readonly string[]).includes(value ?? "");
}

/** Parses `location.hash` ("#/room/kitchen/find", "", "#/"...). */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, "").split("?")[0] ?? "";
  const parts = path.split("/").filter((p) => p !== "");
  if (parts[0] !== "room" || parts[1] === undefined || !ID.test(parts[1]))
    return { screen: "home" };
  const roomId = parts[1];
  const [, , third, fourth, ...rest] = parts;
  if (rest.length > 0) return { screen: "home" };
  if (third === undefined) return { screen: "activity", roomId };
  if (third === "review" && fourth === undefined) return { screen: "review", roomId };
  if (isActivity(third)) {
    if (fourth === undefined) return { screen: "play", roomId, activity: third };
    if (fourth === "summary") return { screen: "summary", roomId, activity: third };
  }
  return { screen: "home" };
}

/** Formats a route as a hash, "#/room/kitchen/find". */
export function formatRoute(route: Route): string {
  switch (route.screen) {
    case "home":
      return "#/";
    case "activity":
      return `#/room/${route.roomId}`;
    case "play":
      return `#/room/${route.roomId}/${route.activity}`;
    case "summary":
      return `#/room/${route.roomId}/${route.activity}/summary`;
    case "review":
      return `#/room/${route.roomId}/review`;
  }
}

/**
 * Reads the round seed from the query string (`location.search`, "?seed=42").
 * Only test builds honour it: returns undefined on prod, when absent, or when not a
 * non-negative integer below 2^32. Rounds without a seed use `randomSeed()` (src/core).
 */
export function readSeed(search: string, mode: SiteMode): number | undefined {
  if (mode !== "test") return undefined;
  const raw = new URLSearchParams(search).get("seed");
  if (raw === null || !/^\d+$/.test(raw)) return undefined;
  const seed = Number(raw);
  return seed <= 0xffffffff ? seed : undefined;
}

/** Absolute link to a room (opens its activity choice): for status comments. */
export function roomUrl(mode: SiteMode, roomId: string): string {
  return `${siteOrigin(mode)}/${formatRoute({ screen: "activity", roomId })}`;
}

/** Absolute link to a room's review view on the test site: for status comments. */
export function reviewUrl(roomId: string): string {
  return `${siteOrigin("test")}/${formatRoute({ screen: "review", roomId })}`;
}

/** Absolute link to a site's room list. */
export function homeUrl(mode: SiteMode): string {
  return `${siteOrigin(mode)}/`;
}
