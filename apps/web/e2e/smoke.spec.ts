import { mkdirSync } from "node:fs";

import { expect, test } from "@playwright/test";

test("public homepage smoke", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".home-hero")).toBeVisible();
  await expect(page.getByText("AI Content for Your Facebook Page")).toHaveCount(0);
  await expect(page.getByText("Start Free Trial")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Join beta" }).first()).toBeVisible();

  mkdirSync("e2e/screenshots", { recursive: true });
  await page.screenshot({
    fullPage: true,
    path: "e2e/screenshots/public-home.png",
  });

  const health = await page.request.get("/api/health");
  expect(health.ok()).toBeTruthy();
  const body: unknown = await health.json();
  expect(body).toMatchObject({
    status: "ok",
    service: "pulse-web",
    publishMode: "mock",
    externalWrites: {
      metaPublish: false,
      billableAi: false,
      stripeLive: false,
    },
  });
});
