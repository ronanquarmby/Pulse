import { mkdirSync } from "node:fs";

import { expect, test } from "@playwright/test";

const viewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
] as const;

test.describe("design system catalogue", () => {
  for (const viewport of viewports) {
    test(`fits ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const response = await page.goto("/design-system");
      expect(response?.ok()).toBeTruthy();
      await expect(page.getByRole("heading", { name: "Mirevana components" })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      mkdirSync("e2e/screenshots", { recursive: true });
      await page.screenshot({
        fullPage: true,
        path: `e2e/screenshots/design-system-${viewport.width}x${viewport.height}.png`,
      });
    });
  }

  test("dialog closes from the keyboard", async ({ page }) => {
    await page.goto("/design-system");
    await page.getByRole("button", { name: "Destructive" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete this draft?" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });
});
