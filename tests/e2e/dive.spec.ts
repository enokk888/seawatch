import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("keyboard profile, model gaps and export", async ({ page }) => {
  await page.goto("/?view=atlas");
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
test("immersive view supports keyboard, scroll, model gaps and focus return", async ({
  page,
}) => {
  await page.goto("/?view=dive");
  const launch = page.getByRole("button", { name: "Immersive dive" });
  await launch.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Immersive descent" });
  await expect(dialog.getByText("Synthetic demo")).toBeVisible();
  const slider = dialog.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  await dialog.locator("canvas").hover();
  await page.mouse.wheel(0, 300);
  await expect(slider).toHaveValue("100");
  await expect(dialog.getByText("Model gap")).toBeVisible();
  await dialog
    .getByRole("button", { name: "Science behind this scene" })
    .click();
  await expect(page.locator(".scienceSheet[open]")).toContainText("Practice");
  await page.keyboard.press("Escape");
  await expect(slider).toHaveValue("100");
  await slider.press("End");
  await expect(dialog.getByText("At seabed")).toBeVisible();
  await expect(slider).toHaveValue((await slider.getAttribute("max")) ?? "");
  await slider.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(launch).toBeFocused();
});
test("phone descent stays in bounds and preserves the selected station", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await page.goto("/?view=dive");
  const position = page.getByLabel("Distance from A");
  await position.press("ArrowRight");
  const initial = await position.inputValue();
  await page.getByRole("button", { name: "Immersive dive" }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("slider").tap();
  await expect(dialog.getByRole("slider")).not.toHaveValue("5");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await dialog.getByRole("button", { name: "Exit dive" }).tap();
  await expect(position).toHaveValue(initial);
  await page.close();
});
test("survey depth jump preserves the source date, lateral offset and time difference", async ({
  page,
}) => {
  await page.goto("/?view=dive");
  await page.getByText("Endpoint coordinates").click();
  for (const [label, value] of [
    ["A longitude", "3.412"],
    ["B longitude", "3.414"],
    ["A latitude", "42.556"],
    ["B latitude", "42.556"],
  ])
    await page.getByLabel(label).fill(value);
  await page.getByRole("button", { name: "Apply line" }).click();
  await page.getByRole("button", { name: "Immersive dive" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Next depth band/ }).click();
  await expect(dialog.getByRole("slider")).toHaveValue("310");
  await expect(dialog.getByText(/#1 · 2021-07-17/)).toContainText(
    "259 days before model",
  );
  await expect(dialog.getByText(/#1 · 2021-07-17/)).toContainText(
    "0 m lateral",
  );
});
