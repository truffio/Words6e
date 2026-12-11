import { expect, test } from "@playwright/test";

// Smoke test: the built app loads and shows its site mode (see playwright.config.ts).
test("the built app loads the home screen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  const mode = await page.locator("html").getAttribute("data-site-mode");
  expect(["test", "prod"]).toContain(mode);
  await expect(page.locator('#app [data-screen="home"]')).toBeVisible();
  await expect(page.getByText(`Site mode: ${mode}`)).toBeVisible();

  await page.goto("/?seed=1#/room/fixture-kitchen/find");
  await expect(page.locator('#app [data-screen="play"]')).toBeVisible();
  expect(errors).toEqual([]);
});
