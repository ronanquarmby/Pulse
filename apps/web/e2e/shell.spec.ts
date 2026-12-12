import { mkdirSync } from "node:fs";

import { expect, test } from "@playwright/test";

const viewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
] as const;

async function openDemo(page: import("@playwright/test").Page) {
  await page.goto("/app/overview");
  await page.getByRole("button", { name: "Open demo workspace" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

test("demo guard blocks the workspace", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/app");
  await expect(page).toHaveURL(/\/app\/overview$/);
  await expect(page.getByRole("heading", { name: "Demo workspace" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overview" })).toHaveCount(0);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("overview shell fits and stays disconnected", async ({ page }) => {
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openDemo(page);
    await expect(page.getByText("Not connected").first()).toBeVisible();
    await expect(page.getByText("Credits not issued")).toBeVisible();
    await expect(page.getByText("Connected", { exact: true })).toHaveCount(0);
    await expect(page.getByText(/reach|revenue/i)).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
    mkdirSync("e2e/screenshots", { recursive: true });
    await page.screenshot({
      path: `e2e/screenshots/overview-${viewport.width}x${viewport.height}.png`,
    });
    await page.evaluate(() => window.sessionStorage.clear());
  }
});

test("workspace links and sample states work", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDemo(page);

  const destinations = [
    ["AI Studio", "AI Studio"],
    ["Content Library", "Content Library"],
    ["Schedule", "Calendar"],
    ["Publishing Queue", "Publishing Queue"],
    ["Analytics", "Facebook Analytics"],
    ["Brand DNA", "Brand DNA"],
    ["Settings", "Settings"],
    ["Operations", "Operations"],
  ] as const;

  for (const [link, heading] of destinations) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: link, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText("Demo data").first()).toBeVisible();
    await expect(page.getByText("Coming in next stage")).toHaveCount(0);
  }

  await page.goto("/app/overview");
  await page.getByRole("button", { name: "Error" }).click();
  await expect(page.getByRole("heading", { name: "Sample unavailable" })).toBeVisible();
  await page.getByRole("button", { name: "Show demo data" }).click();
  await expect(page.getByRole("link", { name: /Sample caption queued for Wednesday/ })).toBeVisible();

  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Account" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Leave demo" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  await page.getByRole("link", { name: /Sample caption queued for Wednesday/ }).click();
  await expect(page).toHaveURL(/\/app\/posts\/sample-scheduled$/);
  await expect(page.getByRole("heading", { name: "Post" })).toBeVisible();
  await expect(page.getByLabel("Caption")).toBeVisible();
  await expect(page.getByText("Coming in next stage")).toHaveCount(0);
});

test("tablet menu opens and closes", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await openDemo(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Publishing Queue" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("mobile menu reaches the queue and can be dismissed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDemo(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Menu" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Publishing Queue" }).click();
  await expect(page).toHaveURL(/\/app\/queue$/);
  await expect(page.getByRole("heading", { name: "Publishing Queue" })).toBeVisible();
});

test("leaving the demo returns to the guard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openDemo(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Account" }).click();
  await expect(page.getByRole("heading", { name: "Your details" })).toBeVisible();
  await page.getByRole("button", { name: "Leave demo" }).click();
  await expect(page.getByRole("heading", { name: "Demo workspace" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overview" })).toHaveCount(0);
});
