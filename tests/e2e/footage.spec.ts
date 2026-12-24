import { test, expect } from "@playwright/test";
test("touch archive saves the selected second and reopens its practice record", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/#vents");
  await page.getByRole("button", { name: /Mariana footage/ }).tap();
  const lab = page.getByRole("dialog", { name: "Expedition archive" });
  await expect(lab).toContainText("Synthetic exercise");
  await expect(lab.locator("video")).toHaveCount(0);
  await expect(lab).toContainText("Unknown");
  expect(await lab.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  await lab.getByRole("button", { name: /Practice 1/ }).tap();
  await lab.getByRole("button", { name: "Next second" }).tap();
  await expect(lab).toContainText("3101.0 m");
  await lab.getByText("Save this moment").tap();
  await lab.getByRole("button", { name: "Close expedition archive" }).tap();
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  const entry = page
    .locator(".logItem")
    .filter({ hasText: "Expedition archive" });
  await expect(entry).toContainText("01:00:01 UTC");
  await entry.locator("summary").first().tap();
  const link = await entry
    .getByRole("link", { name: /Open pinned data/ })
    .getAttribute("href");
  expect(link).toContain("cut=1&second=1");
  await page.goto(`/${link}`);
  await expect(lab).toContainText("3101.0 m");
  await page.close();
});
test("archive refuses changed snapshots and supports keyboard recovery", async ({
  page,
}) => {
  await page.route("**/footage/latest.json", (r) =>
    r.fulfill({ body: '"wrong"' }),
  );
  await page.goto("/?study=rov#vents");
  const lab = page.getByRole("dialog", { name: "Expedition archive" });
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.unroute("**/footage/latest.json");
  await lab.getByText("Retry archive").press("Enter");
  await lab.getByRole("slider").press("End");
  await expect(lab).toContainText("3129.0 m");
  await page.keyboard.press("Escape");
  await expect(lab).not.toBeVisible();
  expect(new URL(page.url()).searchParams.has("study")).toBe(false);
  await page.getByRole("button", { name: "Menu" }).press("Enter");
  await page.getByRole("button", { name: /Expedition archive/ }).press("Enter");
  await expect(lab).toContainText("3100.0 m");
});
