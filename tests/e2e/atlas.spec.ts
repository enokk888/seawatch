import { test, expect } from "@playwright/test";
test("offline atlas filters, exports and deep links", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "127.0.0.1") return route.continue();
    external.push(url.href);
    return route.abort();
  });
  await page.goto("/?view=atlas");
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
  await page.goto("/?view=atlas");
  await expect(page.getByText("Release unavailable")).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
});
test("touch viewport can navigate and search", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await page.goto("/?view=atlas");
  await page.getByRole("button", { name: /Filters ·/ }).tap();
  await page.getByPlaceholder("Search").fill("Fixture 2");
  await expect(page.locator(".stats strong").first()).toHaveText("1");
  await page.getByRole("button", { name: "Close panel" }).tap();
  await page.getByRole("button", { name: "Zoom in" }).tap();
  await expect(page).toHaveURL(/z=1.5/);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.close();
});
test("depth exclusions survive reload and citation export", async ({
  page,
}) => {
  await page.goto("/?view=atlas");
  await page.getByRole("button", { name: /300 to <400/ }).click();
  await expect(page.getByText(/2 excluded without depth/)).toBeVisible();
  await expect(page.locator(".stats strong").first()).toHaveText("1");
  await page.reload();
  await expect(page.getByLabel("Observation depth")).toHaveValue("mid");
  await page.getByRole("button", { name: "Share" }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Export citations & filters").click();
  const file = await download;
  const { readFile } = await import("node:fs/promises");
  const data = JSON.parse(await readFile(await file.path(), "utf8"));
  expect(data).toMatchObject({
    version: 2,
    synthetic: true,
    filters: { depth: "mid" },
    selection: { records: 1 },
    releaseQuality: { raw: 3 },
  });
});
test("invalid filters recover on the same release", async ({ page }) => {
  await page.goto("/?year=0000");
  await page.getByText("Reset this snapshot").click();
  await expect(page).toHaveURL(/release=[0-9a-f]{64}/);
  await expect(page.locator(".stats strong").first()).toHaveText("3");
});
test("worker respects the final selection after rapid changes", async ({
  page,
}) => {
  await page.goto("/?layer=Coverage");
  await page.getByLabel("Cell size").selectOption("1000");
  await page.getByLabel("Observation depth").selectOption("known");
  await page.getByLabel("Observation depth").selectOption("unknown");
  await expect(page.getByText("Survey coverage")).toBeVisible();
  await expect(page.locator(".stats strong").first()).toHaveText("2");
});
test("a review-only observation remains distinguishable from an empty cell", async ({
  page,
}) => {
  await page.goto("/?layer=Coverage&x=3.419&y=42.548&show=review");
  await expect(page.getByText("Survey coverage")).toBeVisible();
  await page.locator("canvas").click();
  await expect(page.locator(".comparison")).toContainText("Review only");
  await expect(page.locator(".comparison")).toContainText("TID 17");
  await page.getByPlaceholder("Search").fill("missing-dive");
  await expect(page.locator(".comparison")).toContainText(
    "No matching records",
  );
  await expect(page.locator(".comparison")).toContainText(/hidden by filters/);
});
test("overlapping markers can be examined one at a time", async ({ page }) => {
  await page.goto("/?x=3.416&y=42.552&z=0.55");
  await page.locator("canvas").click();
  await expect(page.getByText("Nearby records · 1 of 3")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Nearby records · 2 of 3")).toBeVisible();
});

test("an empty cell has no release records and a separate terrain source", async ({
  page,
}) => {
  await page.goto("/?layer=Coverage&x=3.55&y=42.5");
  await page.locator("canvas").press("Enter");
  await expect(page.locator(".comparison")).toContainText(
    "No records in this release for this cell",
  );
  await expect(page.locator(".comparison")).toContainText(
    "Seabed at centre · TID 17",
  );
});

test("opening a panel preserves a record focused before the next paint", async ({
  page,
}) => {
  await page.goto("/?view=atlas");
  const opener = page.getByRole("button", { name: "View observations" });
  await opener.evaluate(
    (button) =>
      new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          const record = document.querySelector<HTMLElement>(".record");
          if (!record) return;
          observer.disconnect();
          record.focus();
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
        observer.observe(document.body, { subtree: true, childList: true });
        (button as HTMLButtonElement).click();
      }),
  );
  await expect(page.locator(".record").first()).toBeFocused({ timeout: 1000 });
});
