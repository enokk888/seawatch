import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { AxeBuilder } from "@axe-core/playwright";

test("dated dive stays linked to its report, snapshot and survey subset", async ({
  page,
}) => {
  const meta = JSON.parse(await readFile("data/test/latest.json", "utf8"));
  const pack = JSON.parse(
    gunzipSync(await readFile(`data/test/${meta.revision}.bin`)).toString(),
  );
  for (const row of pack.rows) {
    row.cruise = "CALADU_2021";
    row.date = row.id === 1 ? "2021-07-15" : "2021-07-16";
    row.dive = row.id === 1 ? "PL190-05" : "PL191-06";
  }
  const bytes = Buffer.from(JSON.stringify(pack));
  const revision = createHash("sha256").update(bytes).digest("hex");
  await page.route("**/latest.json", (r) =>
    r.fulfill({ json: { ...meta, revision } }),
  );
  await page.route(`**/${revision}.bin`, (r) =>
    r.fulfill({ body: gzipSync(bytes) }),
  );
  await page.goto("/?view=atlas");
  await page.getByRole("link", { name: "CALADU expedition log" }).click();
  await expect(page.getByText("Synthetic demo", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /coral colony/i }),
  ).toHaveAttribute("href", /102542.pdf#page=13/);
  await expect(page.getByRole("link", { name: /lobster/i })).toHaveAttribute(
    "href",
    /102542.pdf#page=12/,
  );
  await expect(page.locator("video,iframe")).toHaveCount(0);
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page.getByRole("button", { name: "Zoom to dive" }).press("Enter");
  await expect(page.getByRole("img")).toHaveAccessibleName(
    /Selected dive only/,
  );
  await page.getByRole("button", { name: /16 Jul/ }).press("Enter");
  await expect(page.getByText(/No verified sequence/)).toBeVisible();
  await expect(page.getByRole("link", { name: /coral colony/i })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(page.getByRole("heading", { name: "PL191-06" })).toBeVisible();
  await expect(page.getByText(/No recorded depths/)).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  expect(
    await page.locator(".log").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByRole("link", { name: /Explore this dive/ }).click();
  await expect(page).toHaveURL(
    new RegExp(`release=${revision}.*dive=PL191-06`),
  );
  await expect(page.locator(".filters")).toContainText("Filters · 2");
});
test("unmatched releases do not invent expeditions", async ({ page }) => {
  await page.goto("/?view=expedition");
  await expect(page.getByText(/No matching CALADU/)).toBeVisible();
  await expect(page.locator("canvas,video")).toHaveCount(0);
});
