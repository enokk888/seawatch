import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
async function checkPage(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
}
test("pilot panels expose navigable names and restore keyboard focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?view=atlas");
  await page.getByLabel("Observation depth").waitFor();
  await checkPage(page);
  await page
    .getByRole("button", { name: "Observations", exact: true })
    .press("Enter");
  const list = page.getByRole("list", { name: "Survey observations" });
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(list.getByRole("button").first()).toHaveAccessibleName(
    /Fixture 1.*Coral detected.*Demo.*310 m/,
  );
  await checkPage(page);
  const find = page.getByLabel("Original row number");
  await find.fill("2");
  await find.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Observation #2" }),
  ).toBeFocused();
  await checkPage(page);
  await page.keyboard.press("Escape");
  await expect(list.getByRole("button").nth(1)).toBeFocused();
  await page.getByRole("button", { name: "Adjust filters" }).click();
  await page.getByLabel("Observation depth").selectOption("mid");
  await page.getByRole("button", { name: "Observations", exact: true }).click();
  await find.fill("2");
  await find.press("Enter");
  await expect(page.getByRole("alert")).toContainText(
    "outside the current filters",
  );
  await find.fill("99");
  await find.press("Enter");
  await expect(page.getByRole("alert")).toContainText("No such row");
});
test("phone drawer hides background controls and returns to the opener", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 320, height: 640 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/?view=atlas");
  const filters = page.getByRole("button", { name: /Filters ·/ });
  await filters.waitFor();
  await checkPage(page);
  await filters.tap();
  await expect(page.getByRole("button", { name: "Zoom in" })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Survey filters" }),
  ).toBeFocused();
  await checkPage(page);
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll("button,nav a,select")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && r.height && (r.height < 32 || r.width < 32);
        })
        .map((el) => el.textContent),
    ),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
  await context.close();
});
test("keyboard users can sample grid origins, compare cells and inspect a marker", async ({
  page,
}) => {
  await page.goto("/?layer=Coverage&x=3.419&y=42.548&show=review");
  const map = page.locator("canvas");
  await map.press("Enter");
  await expect(page.locator(".comparison")).toContainText("Review only");
  await map.press("ArrowRight");
  await expect(page.locator(".readout")).not.toContainText("3.4190");
  await map.press("Space");
  await expect(page.locator(".comparison")).toHaveCount(2);
  await page.getByRole("button", { name: "Origins" }).press("Enter");
  await map.press("ArrowLeft");
  await expect(page.locator(".readout")).toContainText(
    "Combined direct methods",
  );
  await map.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Observation #3" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(map).toBeFocused();
});
test("pinned releases survive a stale or offline pointer, never a corrupt binary", async ({
  page,
}) => {
  await page.goto("/?view=atlas");
  await page.locator("canvas").waitFor();
  await expect(page).toHaveURL(/release=[0-9a-f]{64}/);
  const link = page.url();
  await page.route("**/latest.json", (r) =>
    r.fulfill({
      json: { version: 1, synthetic: true, revision: "d".repeat(64) },
    }),
  );
  await page.goto(link);
  await expect(
    page.getByText(/differs from the current release/),
  ).toBeVisible();
  await page.route("**/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.goto(link);
  await expect(page.getByText(/verified linked snapshot/)).toBeVisible();
  await page.route("**/*.bin", (r) => r.fulfill({ body: "broken" }));
  await page.goto(link);
  await expect(page.getByText("Release unavailable")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("retry keeps a pinned link intact and never swaps in the latest release", async ({
  page,
}) => {
  await page.goto("/?id=1");
  await expect(page.getByText("Observation #1")).toBeVisible();
  const pinned = page.url();
  await page.route("**/*.bin", (r) => r.fulfill({ status: 503 }), { times: 1 });
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("linked snapshot");
  await expect(page).toHaveURL(pinned);
  const audit = await new AxeBuilder({ page }).include(".recovery").analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(page.getByText("Observation #1")).toBeVisible();
  await expect(page).toHaveURL(pinned);
});

test("first visit explains symbols and follows the current evidence by keyboard", async ({
  page,
}) => {
  await page.goto("/?view=atlas");
  const start = page.getByRole("button", { name: "Start here" });
  await start.press("Enter");
  const guide = page.getByRole("dialog", { name: "Reading the canyon map" });
  await expect(guide).toContainText("Synthetic demo");
  await checkPage(page);
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
  await start.press("Enter");
  await guide.getByRole("button", { name: /spot coral/ }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeFocused();
  await start.press("Enter");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
  await page.goto("/?show=review");
  await start.click();
  await expect(guide).toContainText("No coral detections match");
  await guide.getByRole("button", { name: /survey records/ }).click();
  await expect(
    page.getByText("Survey coverage", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Try a surveyed/)).toHaveCount(0);
});

test("touch guide compares a detection with a gap and keeps both when filtered", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  await page.goto("/?view=atlas");
  await page.getByRole("button", { name: "Start here" }).tap();
  const guide = page.getByRole("dialog");
  expect(await guide.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await guide.getByRole("button", { name: /survey records/ }).tap();
  await page.getByText(/Try a surveyed/).tap();
  const cells = page.locator(".comparison");
  await expect(cells.first()).toContainText("1 with detections");
  await expect(cells.last()).toContainText("No records in this release");
  await page.getByLabel("Dive ID").fill("Fixture 2");
  await expect(cells.first()).toContainText("hidden by filters");
  await expect(cells.last()).toContainText("No records in this release");
  await page.getByRole("button", { name: "Clear comparison" }).tap();
  await expect(cells).toHaveCount(0);
  await context.close();
});
