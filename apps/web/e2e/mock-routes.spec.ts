import { mkdirSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

const routes = [
  ["/app/studio", "AI Studio", "studio"],
  ["/app/library", "Content Library", "library"],
  ["/app/calendar", "Calendar", "calendar"],
  ["/app/queue", "Publishing Queue", "queue"],
  ["/app/analytics", "Facebook Analytics", "analytics"],
  ["/app/brand", "Brand DNA", "brand"],
  ["/app/settings", "Settings", "settings"],
  ["/app/operations", "Operations", "operations"],
  ["/app/posts/sample-scheduled", "Post", "post"],
] as const;

async function openDemo(page: Page) {
  await page.goto("/app/overview");
  await page.getByRole("button", { name: "Open demo workspace" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

test("mock routes fit desktop and mobile", async ({ page }) => {
  mkdirSync("e2e/screenshots", { recursive: true });
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ] as const) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openDemo(page);
    for (const [href, heading, name] of routes) {
      await page.goto(href);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByText("Demo data").first()).toBeVisible();
      await expect(page.getByText("Not connected").first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(1);
      if (viewport.width !== 360) {
        await page.screenshot({
          path: `e2e/screenshots/${name}-${viewport.width}x${viewport.height}.png`,
        });
      }
    }
    await page.evaluate(() => window.sessionStorage.clear());
  }
});

test("studio, library, calendar, queue, brand, and post stay demo-only", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDemo(page);

  await page.goto("/app/studio");
  await page.getByLabel("Prompt").fill("A ceramic cup on a table");
  await page.getByRole("button", { name: "Show sample preview" }).click();
  await expect(page.getByText("No model was called").first()).toBeVisible();
  await expect(page.getByRole("img", { name: "Sample still. No image was generated." })).toBeVisible();

  await page.goto("/app/library");
  await page.getByLabel("Search samples").fill("jar");
  await page.getByRole("button", { name: /Glass jar still/ }).click();
  await expect(page.getByRole("dialog", { name: "Glass jar still" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Uploads are not connected" })).toBeVisible();

  await page.goto("/app/calendar");
  await expect(page.getByText("Africa/Johannesburg").first()).toBeVisible();
  await page.getByRole("button", { name: "Month" }).click();
  await expect(page.getByRole("heading", { name: "December 2026" })).toBeVisible();
  await page.getByRole("button", { name: "Choose sample time" }).click();
  const schedule = page.getByRole("dialog", { name: "Sample time" });
  await schedule.getByLabel("Day").selectOption("Wednesday 9 December");
  await schedule.getByLabel("Time", { exact: true }).selectOption("10:00");
  await page.getByRole("button", { name: "Save sample time" }).click();
  await expect(page.getByText(/Saved in this tab/)).toBeVisible();

  await page.goto("/app/queue");
  await expect(page.getByText("Processing. No request is in flight.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry unavailable" })).toBeDisabled();
  await page.getByRole("button", { name: "Keep for review" }).click();
  await expect(page.getByRole("dialog", { name: "Keep for review" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/app/analytics");
  await expect(page.getByText("Unavailable").first()).toBeVisible();
  await expect(page.getByText(/revenue|monetization is \$|\$\d/i)).toHaveCount(0);
  await expect(page.getByText("Demo count, not a Facebook total")).toBeVisible();

  await page.goto("/app/brand");
  await page.getByLabel("Sample caption").fill("This result is guaranteed.");
  await expect(page.getByText("Banned word in this sample: guaranteed")).toBeVisible();

  await page.goto("/app/settings");
  await expect(page.getByRole("heading", { name: "Facebook connection" })).toBeVisible();
  await page.getByRole("button", { name: "Connect Facebook" }).click();
  await expect(page.getByText("this button does not start login with Meta")).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);

  await page.goto("/app/posts/sample-scheduled");
  await expect(page.getByText("Scheduled", { exact: true })).toBeVisible();
  await page.getByLabel("Caption").fill("A changed caption needs another look.");
  await expect(page.getByText("Review", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Publish unavailable" })).toBeDisabled();
});
