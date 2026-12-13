import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const desktop = [
  { width: 1632, height: 958 },
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
] as const;

const mobile = [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
  { width: 360, height: 640 },
] as const;

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

async function expectHeroInside(page: Page, height: number, width: number) {
  const hero = page.locator(".home-hero");
  await expect(hero).toBeVisible();
  const box = await hero.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
  expect(box.width).toBeGreaterThan(width * 0.45);
}

for (const viewport of desktop) {
  test(`homepage fits ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    const fit = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));
    expect(fit.scrollHeight).toBeLessThanOrEqual(fit.innerHeight);
    await expectNoHorizontalOverflow(page);
    await expectHeroInside(page, viewport.height, viewport.width);
    await expect(page.getByText("AI Content for Your Facebook Page")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Get started" })).toBeVisible();
    await expect(page.getByText("Start Free Trial")).toHaveCount(0);
    await expect(page.getByText("No credit card required")).toHaveCount(0);
    mkdirSync("e2e/screenshots", { recursive: true });
    await page.screenshot({ path: `e2e/screenshots/home-${viewport.width}x${viewport.height}.png` });
  });
}

for (const viewport of mobile) {
  test(`homepage stays usable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expectNoHorizontalOverflow(page);
    const cta = page.getByRole("button", { name: "Get started" });
    await cta.scrollIntoViewIfNeeded();
    await expect(cta).toBeVisible();
    await expect(page.locator(".home-hero")).toBeVisible();
    await expect(page.getByText("Start Free Trial")).toHaveCount(0);
    mkdirSync("e2e/screenshots", { recursive: true });
    await page.screenshot({ path: `e2e/screenshots/home-${viewport.width}x${viewport.height}.png` });
  });
}

test("menu opens the workspace routes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const openMenu = page.getByRole("button", { name: "Open menu" });
  const menu = page.getByRole("navigation", { name: "Menu" });

  await openMenu.click();
  await menu.getByRole("link", { name: "AI Studio" }).click();
  await expect(page).toHaveURL(/\/app\/studio$/);

  await page.goto("/");
  await openMenu.click();
  await menu.getByRole("link", { name: "Schedule" }).click();
  await expect(page).toHaveURL(/\/app\/calendar$/);

  await page.goto("/");
  await openMenu.click();
  await menu.getByRole("link", { name: "Analytics" }).click();
  await expect(page).toHaveURL(/\/app\/analytics$/);

  await page.goto("/");
  await openMenu.click();
  await menu.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/app\/settings$/);
});

test("homepage shows the studio still", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("img", { name: /studio scene/i })).toBeVisible();
  await expect(page.getByRole("group", { name: "Preview position" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Preview. No video is available yet." })).toHaveCount(0);
});

test("menu closes and opens schedule", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Schedule" }).click();
  await expect(page).toHaveURL(/\/app\/calendar$/);
});

test("join and login stay honest", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page.getByRole("button", { name: "Get started" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox")).toHaveCount(0);
  await dialog.getByRole("link", { name: "Read the beta terms" }).click();
  await expect(page).toHaveURL(/\/join$/);
  await expect(page.getByRole("heading", { name: "Join the invite pilot" })).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);

  await page.goto("/login");
  await expect(page.getByText("Sign-in is not enabled.")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
});
