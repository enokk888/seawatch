import { test, expect } from "@playwright/test";

test("touch sample explorer keeps zero, missing, repeated groups and archived notes separate", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/#vents");
  const launch = page.getByRole("button", { name: /View samples/ });
  await launch.tap();
  const lab = page.getByRole("dialog", { name: "Vent samples" });
  await expect(lab).toContainText("Synthetic exercise");
  await expect(lab.locator(".ventResult")).toContainText(
    "2Preserved specimens",
  );
  await expect(lab.locator(".ventJourney")).toContainText("2001-01-01");
  await expect(lab.locator(".ventJourney")).toContainText("2001-05-15");
  expect(await lab.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  await lab.getByRole("button", { name: /Next zero/ }).tap();
  await expect(lab.locator(".ventResult")).toContainText("None recorded");
  await expect(lab.locator(".ventJourney")).toContainText("0 °C");
  await lab.getByRole("button", { name: "Save sample to journal" }).tap();
  await lab.getByRole("button", { name: /Missing °C/ }).tap();
  await expect(lab.locator(".ventJourney")).toContainText("Unreported");
  await expect(lab.locator(".ventMethod")).toContainText("Pre-eruption");
  const groups = lab.locator(".ventSelect select");
  await groups.selectOption("group_b");
  await expect(lab.locator(".ventResult b")).toHaveText("4");
  await groups.selectOption("group_a");
  await expect(lab.locator(".ventResult b")).toHaveText("0");
  await page.keyboard.press("Escape");
  await expect(launch).toBeVisible();
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  const log = page.locator(".logItem").filter({ hasText: "Archived sample" });
  await expect(log).toHaveCount(1);
  await expect(log.locator("summary").first()).toContainText("Practice");
  await expect(log).toContainText("practice-2_tubes");
  await expect(log).toContainText("2002-01-01");
  await expect(log).toContainText("None recorded on this sampler");
  const done = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download chapter" }).tap();
  const stream = await (await done).createReadStream();
  let html = "";
  for await (const part of stream) html += part;
  expect(html).toContain("practice-2_tubes");
  expect(html).toContain("Recovery temperature · 0 °C");
  await page.close();
});

test("a corrupted vent pack stays unavailable until retry, with keyboard return to Science", async ({
  page,
}) => {
  await page.route("**/vents/*.json", (route) =>
    route.request().url().endsWith("latest.json")
      ? route.continue()
      : route.fulfill({ body: "{}" }),
  );
  await page.goto("/#vents");
  await page.getByRole("button", { name: /View samples/ }).waitFor();
  await page.keyboard.press("i");
  await page
    .getByRole("button", { name: /Explore vent samples/ })
    .press("Enter");
  const lab = page.locator(".ventLab");
  await expect(lab.getByRole("alert")).toBeVisible();
  await expect(lab.locator(".ventResult")).toHaveCount(0);
  await page.unroute("**/vents/*.json");
  await lab.getByRole("button", { name: "Retry archive" }).click();
  const matrix = lab.locator(".ventMatrix button");
  await matrix.nth(1).press("ArrowRight");
  await expect(matrix.nth(2)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(page.locator(".scienceSheet[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".diveText")).toBeVisible();
});
