/**
 * Site mode of the running game (contract, plan §3).
 *
 * Chosen at build time: `VITE_SITE_MODE=test|prod npm run build` (default test). vite.config.ts
 * replaces `import.meta.env.VITE_SITE_MODE` with the literal mode. Test-only features (TEST SITE
 * banner, room badges and Review links, review view, missing-word strip, `?seed=`) must check
 * `isTestSite()`.
 *
 * Read at call time (not cached) so component tests can switch modes with
 * `vi.stubEnv("VITE_SITE_MODE", "prod")`.
 */
import { type SiteMode, parseSiteMode } from "./site-mode";

export * from "./site-mode";

export function siteMode(): SiteMode {
  return parseSiteMode(import.meta.env.VITE_SITE_MODE);
}

export function isTestSite(): boolean {
  return siteMode() === "test";
}

export function isProdSite(): boolean {
  return siteMode() === "prod";
}
