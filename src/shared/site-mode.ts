/**
 * Site modes and addresses, without any build-time input: safe to import from Node tools
 * (comment templates, workflow scripts) and from vite.config.ts.
 * The game reads its own mode through `./site.ts`.
 */

/** `test`: testwords6e (every room's latest version, test-only features). `prod`: words6e. */
export type SiteMode = "test" | "prod";

export const SITE_MODES: readonly SiteMode[] = ["test", "prod"];

/** Mode used when VITE_SITE_MODE is unset or empty. */
export const DEFAULT_SITE_MODE: SiteMode = "test";

export const TEST_HOSTNAME = "testwords6e.parjupiter.cloud";
export const PROD_HOSTNAME = "words6e.parjupiter.cloud";

export const SITE_HOSTNAMES: Readonly<Record<SiteMode, string>> = {
  test: TEST_HOSTNAME,
  prod: PROD_HOSTNAME,
};

/** "https://testwords6e.parjupiter.cloud" (no trailing slash). */
export function siteOrigin(mode: SiteMode): string {
  return `https://${SITE_HOSTNAMES[mode]}`;
}

/**
 * Name of the `<meta>` tag carrying the mode in every built `index.html`
 * (`<meta name="words6e-site-mode" content="test">`), also set as `data-site-mode` on `<html>`.
 * Lets container smoke tests check the mode with a plain HTTP request.
 */
export const SITE_MODE_META_NAME = "words6e-site-mode";

/** Parses a VITE_SITE_MODE value: unset or "" → the default; anything but test/prod throws. */
export function parseSiteMode(raw: string | undefined): SiteMode {
  if (raw === undefined || raw === "") return DEFAULT_SITE_MODE;
  if (raw === "test" || raw === "prod") return raw;
  throw new Error(`Invalid VITE_SITE_MODE "${raw}": expected "test" or "prod"`);
}
