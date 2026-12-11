/**
 * App shell and router (coordinator-owned). Screens are rendered from the URL hash
 * (see src/shared/routes.ts). T01 renders placeholders; the screen tasks (T07, T08, T09, T14)
 * write `ScreenRenderer`s under src/game/screens/<screen>/, and the coordinator plugs them into
 * `screens` below at integration (T12).
 */
import {
  type Route,
  type ScreenId,
  SCREEN_IDS,
  formatRoute,
  parseRoute,
  readSeed,
} from "../shared/routes";
import { type SiteMode, siteMode } from "../shared/site";

export interface ScreenContext {
  /** Element the screen renders into; emptied before each screen. */
  root: HTMLElement;
  route: Route;
  mode: SiteMode;
  /** Round seed from `?seed=` (test builds only), else undefined. */
  seed: number | undefined;
  /** Goes to another screen (updates the hash). */
  navigate(route: Route): void;
}

/** Renders a screen; may return a cleanup function, called before the next screen renders. */
export type ScreenRenderer = (ctx: ScreenContext) => void | (() => void);

const SCREEN_TITLES: Record<ScreenId, string> = {
  home: "Room list",
  activity: "Choose an activity",
  play: "Round",
  review: "Review view",
  summary: "Round summary",
};

function placeholder(ctx: ScreenContext): void {
  const { route } = ctx;
  const main = document.createElement("main");
  main.className = "screen";
  main.dataset.screen = route.screen;

  const mode = document.createElement("p");
  mode.className = "site-mode";
  mode.textContent = `Site mode: ${ctx.mode}`;

  const title = document.createElement("h1");
  title.textContent = "Words 6e";

  const screen = document.createElement("p");
  screen.className = "screen-name";
  const details = "roomId" in route ? ` · room ${route.roomId}` : "";
  const activity = "activity" in route ? ` · ${route.activity}` : "";
  screen.textContent = `${SCREEN_TITLES[route.screen]} (placeholder)${details}${activity}`;

  main.append(mode, title, screen);
  ctx.root.append(main);
}

/** One renderer per screen id. */
export const screens: Record<ScreenId, ScreenRenderer> = Object.fromEntries(
  SCREEN_IDS.map((id) => [id, placeholder]),
) as Record<ScreenId, ScreenRenderer>;

/** Applies site-mode rules to a parsed route: the review view does not exist on prod. */
export function resolveRoute(route: Route, mode: SiteMode): Route {
  if (route.screen === "review" && mode !== "test") return { screen: "home" };
  return route;
}

export interface App {
  /** Removes listeners and the current screen. */
  stop(): void;
}

/** Starts the router on `root`, rendering the screen for the current hash. */
export function startApp(root: HTMLElement, win: Window = window): App {
  const mode = siteMode();
  const seed = readSeed(win.location.search, mode);
  let cleanup: void | (() => void);

  const render = (): void => {
    const parsed = parseRoute(win.location.hash);
    const route = resolveRoute(parsed, mode);
    if (route !== parsed) {
      win.history.replaceState(null, "", formatRoute(route));
    }
    if (typeof cleanup === "function") cleanup();
    root.replaceChildren();
    root.dataset.screen = route.screen;
    cleanup = screens[route.screen]({
      root,
      route,
      mode,
      seed,
      navigate: (next) => {
        win.location.hash = formatRoute(next);
      },
    });
  };

  win.addEventListener("hashchange", render);
  render();
  return {
    stop() {
      win.removeEventListener("hashchange", render);
      if (typeof cleanup === "function") cleanup();
      root.replaceChildren();
    },
  };
}
