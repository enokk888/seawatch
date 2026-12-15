import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
test.beforeEach(async ({ page }) => {
  const assets = new Map<string, Buffer>();
  function store(bytes: Buffer, extension: string) {
    const key = `${createHash("sha256").update(bytes).digest("hex")}.${extension}`;
    assets.set(key, bytes);
    return key;
  }
  // A transparent single pixel for map loading. Synthetic observations live only in this test.
  const pixel = store(
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
    "png",
  );
  const region = (name: string, group: string) => {
    const t = {
      id: 1,
      name,
      label: "Demo",
      family: "",
      clade: "",
      authority: "",
      citation: "demo",
      aliases: ["Old name"],
      group,
    };
    const r = {
      id: "test",
      taxon: 1,
      original: "original",
      source: "sample",
      lon: 3.4,
      lat: 42.54,
      name,
      date: "",
      year: null,
      lo: null,
      hi: null,
      event: "",
      accuracy: "",
      method: "",
      flags: [],
    };
    return store(
      gzipSync(
        JSON.stringify({
          taxa: [t],
          rows: [r],
          sources: {
            sample: {
              title: "Synthetic",
              credit: "Sample",
              license: "test",
              url: "https://example.org",
            },
          },
          excluded: {},
          review: [],
        }),
      ),
      "bin",
    );
  };
  const images = Object.fromEntries(
    [
      "world",
      "lion",
      "monterey",
      "habitat",
      "confidence",
      "legend",
      "origins",
    ].map((k) => [k, pixel]),
  );
  const file = store(
    Buffer.from(
      JSON.stringify({
        version: 1,
        synthetic: true,
        images,
        regions: {
          lion: region("Sample plant", "Plants & algae"),
          monterey: region("Sample sponge", "Sponges"),
        },
      }),
    ),
    "json",
  );
  assets.set("latest.json", Buffer.from(JSON.stringify({ file })));
  await page.route("**/life/*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop() || "";
    if (!new URL(route.request().url()).pathname.startsWith("/life/"))
      return route.continue();
    return route.fulfill({
      status: assets.has(name) ? 200 : 404,
      body: assets.get(name),
    });
  });
});
test("synonyms, profile and record survive a reload", async ({ page }) => {
  await page.goto("/?explore=lion");
  await page.getByLabel("Search species").fill("old name");
  await page.getByRole("button", { name: /Sample plant/ }).click();
  await expect(page.getByText("Also indexed as Old name.")).toBeVisible();
  await page.getByText("Browse records").click();
  await expect(page).toHaveURL(/record=test/);
  await page.reload();
  await expect(page.getByText("Source name · Sample plant")).toBeVisible();
  await page.getByRole("link", { name: "Monterey Bay" }).click();
  await expect(page.getByText("Sample sponge")).toBeVisible();
  await expect(page).not.toHaveURL(/record=test/);
});
test("habitat switch preserves records and failed confidence is visible", async ({
  page,
}) => {
  await page.goto("/?explore=lion");
  await page.getByText("Habitat", { exact: true }).click();
  await expect(page.getByText("1 selected OBIS records")).toBeVisible();
  await page.getByText("Confidence", { exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText("1 selected OBIS records")).toBeVisible();
});
test("mobile expedition controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?explore=world");
  await page.getByRole("button", { name: "Expeditions" }).click();
  await page
    .getByRole("complementary")
    .getByRole("link", { name: /Gulf of Lion/ })
    .click();
  await page.getByRole("button", { name: /Field guide/ }).click();
  await expect(page.getByText("Sample plant")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
