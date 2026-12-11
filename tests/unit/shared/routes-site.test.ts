import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Route,
  formatRoute,
  homeUrl,
  parseRoute,
  readSeed,
  reviewUrl,
  roomUrl,
} from "../../../src/shared/routes";
import {
  PROD_HOSTNAME,
  TEST_HOSTNAME,
  isProdSite,
  isTestSite,
  parseSiteMode,
  siteMode,
  siteOrigin,
} from "../../../src/shared/site";
import { roomDataPath, roomsIndexPath } from "../../../src/shared/game-data";

describe("routes", () => {
  const cases: [string, Route][] = [
    ["#/", { screen: "home" }],
    ["#/room/fixture-kitchen", { screen: "activity", roomId: "fixture-kitchen" }],
    [
      "#/room/fixture-kitchen/find",
      { screen: "play", roomId: "fixture-kitchen", activity: "find" },
    ],
    ["#/room/kitchen/spell/summary", { screen: "summary", roomId: "kitchen", activity: "spell" }],
    ["#/room/kitchen/review", { screen: "review", roomId: "kitchen" }],
  ];

  it.each(cases)("%s round-trips", (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
    expect(formatRoute(route)).toBe(hash);
  });

  it.each(["", "#", "#/rooms", "#/room/", "#/room/Bad_Id", "#/room/k/dance", "#/room/k/find/x/y"])(
    "%j parses as home",
    (hash) => {
      expect(parseRoute(hash)).toEqual({ screen: "home" });
    },
  );

  it("reads ?seed= on test builds only", () => {
    expect(readSeed("?seed=1", "test")).toBe(1);
    expect(readSeed("?a=b&seed=4294967295", "test")).toBe(4294967295);
    expect(readSeed("?seed=1", "prod")).toBeUndefined();
    expect(readSeed("", "test")).toBeUndefined();
    expect(readSeed("?seed=-3", "test")).toBeUndefined();
    expect(readSeed("?seed=1.5", "test")).toBeUndefined();
    expect(readSeed("?seed=4294967296", "test")).toBeUndefined();
  });

  it("builds absolute links for status comments", () => {
    expect(roomUrl("test", "kitchen")).toBe("https://testwords6e.parjupiter.cloud/#/room/kitchen");
    expect(roomUrl("prod", "kitchen")).toBe("https://words6e.parjupiter.cloud/#/room/kitchen");
    expect(reviewUrl("kitchen")).toBe("https://testwords6e.parjupiter.cloud/#/room/kitchen/review");
    expect(homeUrl("prod")).toBe("https://words6e.parjupiter.cloud/");
  });

  it("game data paths", () => {
    expect(roomsIndexPath()).toBe("data/rooms.json");
    expect(roomDataPath("kitchen")).toBe("data/rooms/kitchen/room-data.json");
  });
});

describe("site mode", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("parses VITE_SITE_MODE with test as the default", () => {
    expect(parseSiteMode(undefined)).toBe("test");
    expect(parseSiteMode("")).toBe("test");
    expect(parseSiteMode("prod")).toBe("prod");
    expect(() => parseSiteMode("production")).toThrow(/Invalid VITE_SITE_MODE "production"/);
  });

  it("hostnames", () => {
    expect(TEST_HOSTNAME).toBe("testwords6e.parjupiter.cloud");
    expect(PROD_HOSTNAME).toBe("words6e.parjupiter.cloud");
    expect(siteOrigin("prod")).toBe("https://words6e.parjupiter.cloud");
  });

  it("is read at call time, so tests can switch it", () => {
    vi.stubEnv("VITE_SITE_MODE", "prod");
    expect(siteMode()).toBe("prod");
    expect(isProdSite()).toBe(true);
    vi.stubEnv("VITE_SITE_MODE", "test");
    expect(isTestSite()).toBe(true);
  });
});
