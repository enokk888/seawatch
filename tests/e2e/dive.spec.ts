import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("keyboard profile, model gaps and export", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Dive" }).click();
  await expect(page.getByText("Synthetic demo", { exact: true })).toBeVisible();
  const slider = page.getByLabel("Argo level");
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", /Gap/);
  await page.getByLabel("Profile variable").selectOption("3");
  await expect(slider).toHaveAttribute("aria-valuetext", /38.200/);
  await expect(page.getByText(/Model at float/)).toHaveCount(0);
  await page.getByLabel("Profile variable").selectOption("4");
  await page.getByLabel("Model depth").selectOption("1");
  await expect(page.getByText(/Model at float/)).toContainText("Gap");
  await page.getByLabel("Model day").selectOption("1");
  await expect(page.getByText(/Model at float/)).toContainText("11.000");
  await page.getByRole("button", { name: "Model overlay" }).click();
  await page.getByLabel("Distance from A").press("Home");
  await expect(page.getByLabel("Distance from A")).toHaveAttribute(
    "aria-valuetext",
    "0.00 km",
  );
  await page.getByLabel("Corridor width").selectOption("5000");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  const csv = await readFile(await (await file).path(), "utf8");
  expect(csv).toContain('"lateral_m"');
  expect(csv).toContain('"grid","0"');
  expect(csv).toContain('"5000"');
});
test("touch drawing, coordinate validation and descent", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await page.goto("/?view=dive");
  await page.getByRole("button", { name: "Draw line" }).tap();
  const target = page.getByLabel("Place endpoint");
  await target.tap({ position: { x: 140, y: 76 } });
  await target.tap({ position: { x: 200, y: 142 } });
  await expect(target).toHaveCount(0);
  await page.getByText("Endpoint coordinates").tap();
  for (const point of ["A", "B"]) {
    await page.getByLabel(`${point} longitude`).fill("3.4");
    await page.getByLabel(`${point} latitude`).fill("42.54");
  }
  await page.getByRole("button", { name: "Apply line" }).tap();
  await expect(page.getByRole("alert")).toContainText("one metre");
  await page.getByLabel("B longitude").fill("3.55");
  await page.getByRole("button", { name: "Apply line" }).tap();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.getByLabel("Descent level").press("End");
  await expect(page.getByLabel("Descent level")).toHaveAttribute(
    "aria-valuetext",
    "100.0 m",
  );
  expect(
    await page.evaluate(() => document.querySelector(".dive")?.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.close();
});
test("fails closed on corrupted release", async ({ page }) => {
  await page.route("**/dive/*.json", (route) =>
    route.fulfill({ json: "0".repeat(64) }),
  );
  await page.goto("/?view=dive");
  await expect(page.getByText("Dive unavailable")).toBeVisible();
});
test("empty Argo subset keeps the model and section usable", async ({
  page,
}) => {
  const { createHash } = await import("node:crypto");
  const dir = "data/test/dive/";
  const id = JSON.parse(await readFile(`${dir}latest.json`, "utf8"));
  const data = JSON.parse(await readFile(`${dir + id}.json`, "utf8"));
  const body = JSON.stringify({ ...data, casts: [] });
  const hash = createHash("sha256").update(body).digest("hex");
  await page.route("**/dive/latest.json", (route) =>
    route.fulfill({ json: hash }),
  );
  await page.route(`**/dive/${hash}.json`, (route) => route.fulfill({ body }));
  await page.goto("/?view=dive");
  await expect(
    page.getByText("No Argo profiles in this release."),
  ).toBeVisible();
  await expect(page.getByLabel("Distance from A")).toBeVisible();
});
