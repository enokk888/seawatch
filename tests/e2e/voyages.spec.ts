import { test, expect } from "@playwright/test";
test("profile controls follow the clock and reset between sites", async ({
  page,
}) => {
  await page.goto("/#world");
  await page.getByRole("link", { name: "Expedition atlas" }).click();
  const card = page.locator(".voyCard");
  await expect(card).toContainText("Synthetic practice");
  const slider = card.getByRole("slider");
  await slider.press("End");
  await expect(card).toContainText("00:20:00 UTC");
  await card.getByRole("button", { name: "Practice stop" }).press("Enter");
  await expect(slider).toHaveValue("500");
  await card.getByRole("button", { name: "Play 60×" }).click();
  await expect(slider).toHaveValue("700", { timeout: 9000 });
  await card.getByRole("combobox").selectOption("1");
  await expect(slider).toHaveValue("0");
  await expect(card).toContainText("Stetson Mesa South");
  await expect(card.locator("img")).toHaveCount(0);
});
test.describe("touch atlas", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });
  test("rejects a changed profile and recovers on request", async ({
    page,
  }) => {
    await page.route("**/voyages/latest.json", (route) =>
      route.fulfill({ json: "wrong.json" }),
    );
    await page.goto("/#voyages");
    const card = page.locator(".voyCard");
    await expect(card.getByRole("alert")).toBeVisible();
    await expect(card.getByRole("slider")).toHaveCount(0);
    await page.unroute("**/voyages/latest.json");
    await card.getByRole("button", { name: "Retry profiles" }).tap();
    await card.getByRole("button", { name: "Ascent" }).tap();
    await expect(card.getByRole("slider")).toHaveValue("700");
    expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
  });
});
