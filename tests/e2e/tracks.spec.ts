import { test, expect } from "@playwright/test";
test("touch migration pauses at missing fixes and archives a selected tag, never a sighting", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/#arctic");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Free swim").tap();
  await button("Migrations").tap();
  await button("Whale field station ↗").tap();
  const lab = page.getByRole("dialog", { name: "Whale field station" });
  await expect(lab).toContainText("Synthetic exercise");
  await button("Follow tag").tap();
  await expect(lab).toContainText("Gap · 26 h 0 min");
  await expect(lab).toContainText("Fix 2 of 3");
  await button("Skip gap").tap();
  await expect(lab).toContainText("destination is unknown");
  expect(await lab.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  await button("Save to journal").tap();
  await button("Hydrophone").tap();
  await expect(lab.locator("audio")).toHaveCount(0);
  await button("Tag tracks").tap();
  await expect(lab).toContainText("Fix 3 of 3");
  await button("Close field station").tap();
  await expect(button("Begin crossing")).toBeVisible();
  await button("Expedition journal").tap();
  await expect(
    page.locator(".logItem").filter({ hasText: "Regional evidence" }),
  ).toContainText("2021-04-02 10:00");
  await page.close();
});
test("unreviewed tag release can be retried, with keyboard and menu access", async ({
  page,
}) => {
  await page.route("**/tracks/latest.json", (r) =>
    r.fulfill({ body: '"unreviewed"' }),
  );
  await page.goto("/?study=fin");
  const lab = page.getByRole("dialog", { name: "Whale field station" });
  await expect(lab.getByRole("alert")).toBeVisible();
  await page.unroute("**/tracks/latest.json");
  await lab.getByText("Retry tracks").press("Enter");
  await lab.getByRole("slider").press("End");
  await expect(lab).toContainText("Fix 3 of 3");
  await page.keyboard.press("Escape");
  await expect(lab).not.toBeVisible();
  await page.getByRole("button", { name: "Menu" }).press("Enter");
  await page.getByRole("button", { name: "Instruments" }).press("Enter");
  await page
    .getByRole("button", { name: /Whale field station/ })
    .press("Enter");
  await expect(lab).toContainText("Fix 1 of 3");
});
