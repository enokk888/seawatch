import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

async function open(page: Page) {
  await page.getByRole("button", { name: "Notebook", exact: true }).click();
  await expect(page.getByLabel("Investigation title")).toBeEnabled();
}
async function save(page: Page) {
  await page.getByRole("button", { name: "Save investigation" }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
}
async function file(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export JSON" }).click();
  return JSON.parse(await readFile(await (await download).path(), "utf8"));
}
test("private by default, full backup by choice, imports a separate draft", async ({
  page,
}) => {
  await page.goto("/?id=1");
  await open(page);
  await page.getByLabel("Investigation title").fill("Western wall");
  await page.getByLabel("Hypothesis").fill("private idea");
  await page.getByLabel("Research notes").fill("private text");
  await page.getByRole("button", { name: "Add observation" }).click();
  await page.getByLabel("Selection annotation").fill("private context");
  await save(page);
  await expect(page).not.toHaveURL(/private|Western/);
  const minimal = await file(page);
  expect(JSON.stringify(minimal)).not.toContain("private");
  expect(minimal.entries[0]).toMatchObject({
    record: { id: 1, depth: 310 },
    synthetic: true,
    area: { records: 3 },
  });
  expect(minimal.entries[0].citations.length).toBe(2);
  await page.getByLabel("Include private writing").check();
  const full = await file(page);
  expect(full.notes).toBe("private text");
  expect(full.entries[0].annotation).toBe("private context");
  await expect(page.getByLabel("Include private writing")).not.toBeChecked();
  const input = page.getByLabel("Investigation file");
  await input.setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByText(/Cannot import/)).toBeVisible();
  await expect(page.getByLabel("Research notes")).toHaveValue("private text");
  await input.setInputFiles({
    name: "copy.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(full)),
  });
  await page.getByLabel("Investigation title").fill("Imported copy");
  await save(page);
  await expect(page.locator(".nbLibrary button[aria-pressed]")).toHaveCount(2);
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Notebook" })).toBeFocused();
});
test("two selections compare, reload and reopen the same original selection", async ({
  page,
}) => {
  await page.goto("/?depth=mid&id=1");
  await open(page);
  await page.getByLabel("Investigation title").fill("Compare records");
  await page.getByRole("button", { name: "Add observation" }).click();
  await save(page);
  await page.goto("/?depth=unknown&id=2");
  await open(page);
  await page.getByRole("button", { name: "Add observation" }).click();
  await save(page);
  await page.goto("/?view=notebook");
  const boxes = page.getByLabel("Compare", { exact: true });
  await expect(boxes).toHaveCount(2);
  await boxes.first().check();
  await boxes.last().check();
  await expect(
    page.getByRole("row", { name: /Missing depth/ }).getByRole("cell"),
  ).toHaveText(["2", "0"]);
  await page.getByRole("button", { name: "Open pinned map" }).last().click();
  await expect(page).toHaveURL(/depth=mid/);
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
});
test("missing releases keep notes readable without falling forward", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?view=atlas");
  await open(page);
  await page.getByLabel("Investigation title").fill("Retain");
  await page.getByLabel("Research notes").fill("local finding");
  await page.getByRole("button", { name: "Add map view" }).click();
  await save(page);
  await page.route("**/*.bin", (r) => r.fulfill({ status: 404 }));
  await page.goto("/?view=notebook");
  await page.getByRole("button", { name: "Open pinned map" }).click();
  await expect(
    page.getByText(/Pinned release or selection unavailable/),
  ).toBeVisible();
  await expect(page.getByLabel("Research notes")).toHaveValue("local finding");
  expect(
    await page
      .locator(".nb")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
});
test("a stale tab cannot overwrite a newer investigation", async ({
  page,
  context,
}) => {
  await page.goto("/?view=notebook");
  await page.getByLabel("Investigation title").fill("Shared tab");
  await save(page);
  const other = await context.newPage();
  await other.goto("/?view=notebook");
  await expect(other.getByLabel("Investigation title")).toHaveValue(
    "Shared tab",
  );
  await page.getByLabel("Research notes").fill("Newest");
  await save(page);
  await other.getByLabel("Research notes").fill("Outdated");
  await other.getByRole("button", { name: "Save investigation" }).click();
  await expect(other.getByText(/Changed in another tab/)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Research notes")).toHaveValue("Newest");
});
