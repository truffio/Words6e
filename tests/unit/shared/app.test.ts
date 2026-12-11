// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveRoute, startApp, type App } from "../../../src/game/app";

describe("router stub", () => {
  let app: App | undefined;
  afterEach(() => {
    app?.stop();
    app = undefined;
    vi.unstubAllEnvs();
    window.location.hash = "";
  });

  async function show(hash: string): Promise<HTMLElement> {
    const root = document.createElement("div");
    window.location.hash = hash;
    app = startApp(root);
    await Promise.resolve();
    return root;
  }

  it.each([
    ["#/", "home"],
    ["#/room/fixture-kitchen", "activity"],
    ["#/room/fixture-kitchen/find", "play"],
    ["#/room/fixture-kitchen/find/summary", "summary"],
    ["#/room/fixture-kitchen/review", "review"],
  ])("%s renders the %s placeholder with the site mode", async (hash, screen) => {
    const root = await show(hash);
    expect(root.dataset.screen).toBe(screen);
    expect(root.querySelector(`[data-screen="${screen}"]`)).not.toBeNull();
    expect(root.textContent).toContain("Site mode: test");
  });

  it("follows hash changes", async () => {
    const root = await show("#/");
    window.location.hash = "#/room/fixture-kitchen/find";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(root.dataset.screen).toBe("play");
    expect(root.textContent).toContain("room fixture-kitchen");
  });

  it("has no review view on prod", async () => {
    vi.stubEnv("VITE_SITE_MODE", "prod");
    const root = await show("#/room/fixture-kitchen/review");
    expect(root.dataset.screen).toBe("home");
    expect(root.textContent).toContain("Site mode: prod");
    expect(resolveRoute({ screen: "review", roomId: "k" }, "prod")).toEqual({ screen: "home" });
    expect(resolveRoute({ screen: "review", roomId: "k" }, "test")).toEqual({
      screen: "review",
      roomId: "k",
    });
  });
});
