import { AxeBuilder } from "@axe-core/playwright";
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
          rows:
            group === "Sponges"
              ? [
                  r,
                  {
                    ...r,
                    id: "early",
                    year: 1998,
                    date: "1998",
                    event: "visit-a",
                  },
                  {
                    ...r,
                    id: "late",
                    year: 2000,
                    date: "2000",
                    event: "visit-b",
                  },
                  {
                    ...r,
                    id: "repeat",
                    year: 2000,
                    date: "2000",
                    event: "visit-b",
                  },
                  { ...r, id: "missing", year: 2002, date: "2002", event: "" },
                ]
              : [r],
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
test("timeline separates observation years, sampling visits and publication", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?explore=monterey");
  await page.getByRole("button", { name: "Time machine" }).click();
  const slider = page.getByRole("slider", { name: "Observation year" });
  await expect(slider).toBeFocused();
  await expect(slider).toHaveValue("1998");
  const audit = await new AxeBuilder({ page })
    .include(".timeMachine")
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await slider.press("ArrowRight");
  await expect(page.getByText(/No records this year/)).toBeVisible();
  await page.getByRole("button", { name: "Next sampled year" }).click();
  await expect(slider).toHaveValue("2000");
  await expect(page.locator(".timeStats b")).toHaveText(["3", "2"]);
  await expect(page.getByText("3 selected NOAA records")).toBeVisible();
  await expect(page.locator(".timeMachine")).toContainText(
    "1 undated excluded",
  );
  await expect(page.locator(".timeMachine")).toContainText(
    "Counts cannot establish population trends",
  );
  await expect(page.locator(".timeMachine")).not.toContainText(
    /population (growth|increase)|more animals/i,
  );
  await page.getByText("Timeline methods").click();
  await expect(
    page.getByText(/Publication dates are unavailable/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Browse 2000" }).click();
  await expect(page).toHaveURL(/through=2000&record=late/);
  await page.reload();
  await expect(slider).toHaveValue("2000");
  await expect(page.getByText("Source name · Sample sponge")).toBeVisible();
  await slider.press("Home");
  await expect(page).not.toHaveURL(/record=/);
  await page.getByRole("button", { name: "Close time machine" }).click();
  await expect(
    page.getByRole("button", { name: "Time machine" }),
  ).toBeFocused();
  await expect(page.getByText("5 selected NOAA records")).toBeVisible();
});
test.describe("touch playback", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });
  test("timeline pauses and replays only sampled years on touch screens", async ({
    page,
  }) => {
    await page.goto("/?explore=monterey&through=2002");
    const slider = page.getByRole("slider");
    await page.getByRole("button", { name: "Replay timeline" }).tap();
    await expect(slider).toHaveValue("1998");
    await page.getByRole("button", { name: "Pause timeline" }).tap();
    await page.getByRole("button", { name: "Play timeline" }).tap();
    await expect(slider).toHaveValue("2000");
    await expect(slider).toHaveValue("2002");
    await expect(
      page.getByRole("button", { name: "Replay timeline" }),
    ).toBeVisible();
    await expect(page.locator(".timeStats b")).toHaveText(["4", "2"]);
    expect(
      await page
        .locator(".timeMachine")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await page.getByRole("button", { name: "Browse 2002" }).tap();
    await expect(page.getByText("Source name · Sample sponge")).toBeVisible();
  });
});
test("missing and incompatible observation dates cannot reveal future records", async ({
  page,
}) => {
  await page.goto("/?explore=lion");
  await expect(
    page.getByRole("button", { name: "No dated records" }),
  ).toBeDisabled();
  await page.goto("/?explore=monterey&through=1998&record=late");
  await expect(
    page.getByText("Record unavailable in this region"),
  ).toBeVisible();
  await page.goto("/?explore=monterey&through=2042");
  await expect(page.getByText("Observation year unavailable")).toBeVisible();
});

test("timeline filters and shared record IDs respect the same selection", async ({
  page,
}) => {
  await page.goto("/?explore=monterey&through=2000");
  const input = page.getByLabel("Search species");
  await input.fill("no matches");
  await expect(page.locator(".timeStats b")).toHaveText(["0", "0"]);
  await expect(
    page.getByRole("button", { name: "Browse 2000" }),
  ).toBeDisabled();
  await input.fill("old name");
  await expect(page.locator(".timeStats b")).toHaveText(["3", "2"]);
  await page.getByRole("button", { name: /Sample sponge/ }).click();
  await expect(page.getByText("3 regional records")).toBeVisible();
  await page.goto("/?explore=monterey&through=2000&record=late&group=Corals");
  await expect(
    page.getByText("Record unavailable in this region"),
  ).toBeVisible();
});
