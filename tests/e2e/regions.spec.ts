import { test, expect } from "@playwright/test";
const gap = "No matching evidence in this release";
test("touch swath keeps both dates and preserves missing depth in a practice entry", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/#kelp");
  await page.getByRole("button", { name: /Monterey Bay · Kelp surveys/ }).tap();
  const lab = page.getByRole("dialog", { name: "Kelp surveys" });
  for (const text of [
    "Synthetic exercise",
    "2001-08-16",
    "2023-11-30",
    "Depth unavailable",
    "3 giant kelp",
    "13 stipes",
    gap,
  ])
    await expect(lab).toContainText(text);
  await lab.getByText("Counts by stipes per kelp").tap();
  await expect(lab.locator("tbody tr")).toHaveCount(2);
  expect(await lab.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  await lab.getByRole("button", { name: "Save to journal" }).tap();
  await lab.getByRole("button", { name: "Close regional evidence" }).tap();
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  const entry = page
    .locator(".logItem")
    .filter({ hasText: "Regional evidence" });
  await expect(entry).toContainText("Practice");
  await expect(entry).toContainText("2001-08-16");
  await page.close();
});
test("ice rejects changed releases and distinguishes missing from open water", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/regions/latest.json", (route) =>
    route.fulfill({ body: '"wrong"' }),
  );
  await page.goto("/#arctic");
  await expect(page.getByRole("button", { name: "Free swim" })).toBeVisible();
  await page.keyboard.press("i");
  await page.getByRole("button", { name: /Explore Sea ice/ }).press("Enter");
  const lab = page.getByRole("dialog", { name: "Sea ice" });
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.unroute("**/regions/latest.json");
  await lab.getByText("Retry regional data").click();
  await expect(lab.locator("strong")).toHaveText("—");
  await expect(lab).toContainText("Invalid ice mask");
  await lab.getByRole("button", { name: "Previous reading" }).press("Enter");
  await expect(lab.locator("strong")).toHaveText("0%");
  await expect(lab).toContainText("Temporal interpolation");
  await expect(lab).toContainText(gap);
  await page.keyboard.press("Escape");
  await expect(lab).not.toBeVisible();
});
test("grid maps north up and preserves the source type with the overlay hidden", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#abyss");
  await page
    .getByRole("button", { name: /North Pacific · Seafloor map/ })
    .click();
  const lab = page.getByRole("dialog", { name: "Seafloor map" });
  const map = lab.locator(".plainCells");
  await expect(lab).toContainText("Sounding constrained");
  await lab.getByRole("button", { name: /Soundings/ }).click();
  await map.press("ArrowLeft");
  await expect(lab).toContainText("Gravity prediction");
  await map.press("ArrowUp");
  await expect(lab.locator("strong")).toHaveText("4,700 m");
  await map.press("Enter");
  await expect(lab.locator("strong")).toHaveText("4,800 m");
  await expect(lab).toContainText(gap);
});
