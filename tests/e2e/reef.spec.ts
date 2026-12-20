import { test, expect } from "@playwright/test";
test("touch reef preserves a selection across layers and archives a map reading, separate from a sighting", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/#lagoon");
  const map = page.getByRole("dialog", { name: "Reef map" });
  const button = (name: string) =>
    map.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /Maldives · Reef map/ }).tap();
  await expect(map).toContainText("Synthetic exercise");
  await expect(map.locator("h3")).toHaveText("Coral/Algae");
  await button("Zoom map in").tap();
  await button("Reef shape").tap();
  await expect(map.locator("h3")).toHaveText("Reef Crest");
  await expect(map.locator(".atlasCoords")).toContainText("cell 1");
  expect(await map.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  await button("Save to journal").tap();
  await map.locator(".atlasPlot").press("ArrowLeft");
  await expect(map.locator("h3")).toHaveText("Shoreline conflict");
  await button("Mapped land").tap();
  await expect(map.locator("h3")).toHaveText("Mapped land");
  await button("Unclassified").tap();
  await expect(map.locator("h3")).toHaveText("Unclassified");
  await button("Close reef map").tap();
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  const log = page.locator(".logItem").filter({ hasText: "Reef map" });
  await expect(log).toHaveCount(1);
  await expect(log).toContainText("Practice");
  await expect(log).toContainText("Map cell 1");
  await page.close();
});
test("reef light can use a fixed date or resume an accelerated swim after a missing map is retried", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/reef/latest.json", (route) =>
    route.fulfill({ body: '"wrong"' }),
  );
  await page.goto("/#lagoon");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("Free swim")).toBeVisible();
  await page.keyboard.press("i");
  await button("Explore reef map ↗").press("Enter");
  await expect(page.locator(".reefAtlas [role=alert]")).toBeVisible();
  await page.unroute("**/reef/latest.json");
  await button("Retry map").click();
  await page.getByText("Free swim lighting", { exact: true }).click();
  await page.getByLabel("Maldives date").fill("2024-03-20");
  await page.locator(".reefAtlas input[type=range]").press("Home");
  // The label must agree with the selected time before WebGL draws again.
  await page.clock.install({ time: new Date("2025-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2025-01-01T00:00:01Z"));
  await button("Swim at this time").press("Enter");
  const info = page.locator(".swimInfo");
  await expect(info).toContainText("Night · Fixed 2024-03-20 00:00 UTC+5");
  await page.clock.resume();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes")).toContainText(
    "2024-03-20 00:00 UTC+5",
  );
  await page.keyboard.press("Escape");
  await button("Day dive").click();
  await expect(info).toContainText("Day · 4 min cycle");
});
