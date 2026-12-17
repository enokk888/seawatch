import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
test("rank filtered visits, follow evidence and restore a private question", async ({
  page,
}) => {
  await page.goto("/?view=atlas");
  await page.getByRole("button", { name: "Frontier Finder" }).press("Enter");
  const metric = page.getByLabel("Rank cells by");
  await metric.selectOption("visits");
  await expect(page.getByLabel("Ranked cell")).toBeVisible();
  await expect(page.locator(".frontier article")).toContainText("At 1000 m");
  const scan = await new AxeBuilder({ page }).include(".frontier").analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  const candidate = await page.getByLabel("Ranked cell").inputValue();
  await page.getByRole("button", { name: /Latest record/ }).press("Enter");
  await expect(
    page.getByRole("heading", { name: /Observation #/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Ranked cell")).toHaveValue(candidate);
  await page.getByRole("button", { name: "Save as question" }).click();
  await page.getByLabel("Investigation title").fill("Revisit");
  await page.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByLabel("Selection annotation")).toHaveValue(
    /additional dives here\?/,
  );
  await page.getByRole("button", { name: "Save investigation" }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await page.getByRole("button", { name: /Open pinned map/ }).click();
  await expect(page).toHaveURL(/frontier=visits&candidate=/);
  await expect(page.getByLabel("Ranked cell")).toHaveValue(candidate);
  await expect(page).not.toHaveURL(/Revisit|additional/);
});
test("no candidate for review-only evidence, empty map selection or a failed worker", async ({
  page,
}) => {
  await page.goto(
    "/?layer=Coverage&frontier=oldest&show=review&x=3.419&y=42.548",
  );
  await expect(page.locator(".frontier")).toContainText(
    "0 eligible · 1 review only",
  );
  await page.getByLabel("Ranking area").selectOption("picked");
  await expect(page.locator(".frontier")).toContainText(
    "0 eligible · 0 review only",
  );
  await page.locator("canvas").press("Enter");
  await expect(page.locator(".frontier")).toContainText(
    "0 eligible · 1 review only",
  );
  await expect(page.getByLabel("Ranked cell")).toHaveCount(0);
  await page.route("**/coverage.worker.ts*", (r) => r.abort());
  await page.goto("/?layer=Coverage&frontier=records");
  await expect(page.locator(".frontier")).toContainText("Coverage unavailable");
  await expect(page.getByLabel("Ranked cell")).toHaveCount(0);
});
test.describe("touch", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true });
  test("locate a candidate and reopen its panel", async ({ page }) => {
    await page.goto("/?layer=Coverage&frontier=records");
    await page.getByLabel("Cell size").selectOption("1000");
    await expect(page.locator(".frontier article")).toContainText("At 500 m");
    await expect(
      page.locator("aside").evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).resolves.toBe(true);
    await page.getByRole("button", { name: "Locate", exact: true }).tap();
    await expect(page.locator("aside")).not.toBeVisible();
    await page.getByRole("button", { name: /Frontier Finder/ }).tap();
    await expect(page.getByLabel("Rank cells by")).toHaveValue("records");
  });
});
