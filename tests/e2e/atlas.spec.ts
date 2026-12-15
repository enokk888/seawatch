import { test, expect } from "@playwright/test";
test("offline atlas filters, exports and deep links", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await page.goto("/");
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  await page.getByRole("button", { name: "Reported absence" }).click();
  await expect(page.locator(".stats strong").first()).toHaveText("2");
  await page.getByRole("button", { name: "View observations" }).click();
  await page.locator(".record").first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Observation #1")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Observation #1")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByText("Export record").click();
  expect((await download).suggestedFilename()).toMatch(/csv$/);
  await page.getByText("Coverage", { exact: true }).click();
  await page.locator("canvas").click({ position: { x: 400, y: 310 } });
  await expect(page.getByText(/A · /)).toBeVisible();
  expect(external).toEqual([]);
});
test("unavailable release does not fallback", async ({ page }) => {
  await page.route("**/latest.json", (route) => route.fulfill({ status: 404 }));
  await page.goto("/");
  await expect(page.getByText("Release unavailable")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("touch viewport can navigate and search", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Filters ·/ }).tap();
  await page.getByPlaceholder("Search").fill("Fixture 2");
  await expect(page.locator(".stats strong").first()).toHaveText("1");
  await page.getByRole("button", { name: "Close panel" }).tap();
  await page.getByRole("button", { name: "Zoom in" }).tap();
  await expect(page).toHaveURL(/z=1.5/);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.close();
});
