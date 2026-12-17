import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

test("journey follows a verified observation through depth, evidence and research atlas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  await expect(page.getByText("Illustrative scene")).toBeVisible();
  await expect(page).toHaveURL(/view=journey&release=/);
  const release = new URL(page.url()).searchParams.get("release");
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("link", { name: "Dive here" }).press("Enter");
  await expect(page.locator("h1")).toBeFocused();
  const slider = page.getByLabel("Illustrative depth in metres");
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect(page.getByText("310 m", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "View evidence" }).press("Enter");
  await expect(page.getByText("Observation #1")).toBeVisible();
  await expect(page.getByRole("link", { name: /SEANOE/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Save to notebook" }).click();
  await expect(page.getByLabel("Investigation title")).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Open in research atlas" }).click();
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("release")).toBe(release);
});
test("phone selects a gap and keeps the selected square on the atlas", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("link", { name: "Unknown" }).tap();
  await page.getByRole("button", { name: /Square 1, 0 records/ }).tap();
  await expect(page.getByText("No survey records")).toBeVisible();
  await page.getByRole("link", { name: "Compare in atlas" }).tap();
  await page.getByRole("button", { name: /Compare cells ·/ }).tap();
  await expect(
    page.getByText("No records in this release for this cell"),
  ).toBeVisible();
  await context.close();
});
test("unavailable globe keeps the journey usable and search reaches the atlas", async ({
  page,
}) => {
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.goto("/");
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Globe unavailable");
  await page.getByRole("link", { name: "Fly to canyon" }).click();
  await page.getByRole("button", { name: "Search destinations" }).click();
  await page.getByRole("searchbox").fill("research atlas");
  await page.getByRole("link", { name: /Research atlas/ }).click();
  await expect(page.getByLabel("Dive ID")).toBeVisible();
});
