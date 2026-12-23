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
      "basin",
      "gulf",
      "lion",
      "monterey",
      "habitat",
      "confidence",
      "legend",
      "origins",
    ].map((k) => [k, pixel]),
  );
  // Constant terrain compresses to a few kilobytes. One signed cell at the dateline.
  const grid = Buffer.alloc(1440 * 720 * 3);
  grid.writeInt16LE(-4567, 2 * 1439);
  grid[1440 * 720 * 2 + 1439] = 11;
  const grids = store(
    gzipSync(
      JSON.stringify({
        135209: {
          raw: "1".repeat(64),
          cells: [
            [107, 91, 7],
            [0, 30, 2],
          ],
        },
      }),
    ),
    "bin",
  );
  const world = {
    grid: store(gzipSync(grid), "bin"),
    places: store(
      gzipSync(
        JSON.stringify([
          { id: 563, name: "Sample Trench", lon: 180, lat: -90 },
        ]),
      ),
      "bin",
    ),
  };
  const file = store(
    Buffer.from(
      JSON.stringify({
        version: 1,
        synthetic: true,
        grids,
        world,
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
test("world search, grid provenance, contour and terrain settings survive reload", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".bin")) requests.push(r.url());
  });
  await page.goto("/?explore=world");
  const input = page.getByLabel("Find a seafloor feature");
  await input.fill("Sample trench");
  await input.press("Enter");
  const scene = page.locator(".terrainScene");
  await expect(scene).toContainText("-4,567 m");
  await expect(scene).toContainText("Multibeam · TID 11");
  await expect(page.locator(".terrainScene canvas")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.getByLabel("Terrain width").selectOption("16");
  await page.getByRole("slider").press("End");
  await page.getByRole("button", { name: /Contours/ }).click();
  await expect(page).toHaveURL(/az=37&tilt=51&ex=40&span=16&flat=0&lines=0/);
  expect(requests).toHaveLength(2);
  await page.reload();
  await expect(scene).toContainText("Sample Trench");
  await expect(page.getByRole("slider")).toHaveValue("40");
  await expect(page.getByRole("button", { name: /Contours/ })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByRole("button", { name: "3D" }).click();
  await expect(page.getByRole("slider")).toHaveCount(0);
  await page.locator(".terrainScene canvas").press("ArrowUp");
  await expect(scene).toContainText("89.000° S");
  await page.getByRole("button", { name: "Globe", exact: true }).click();
  await page.getByLabel(/Ocean globe/).press("Enter");
  await expect(scene).toContainText("89.000° S");
  const audit = await new AxeBuilder({ page })
    .include(".terrainScene")
    .analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
});
test("bad terrain and missing regional packs fail visibly and independently", async ({
  page,
}) => {
  await page.route("**/life/*.bin", (r) => r.fulfill({ body: "broken" }));
  await page.goto("/?explore=world&layer=Terrain");
  await expect(page.locator(".terrainError")).toContainText("unavailable");
  await expect(page.locator(".gridSample")).toHaveCount(0);
  await page
    .getByRole("link", { name: /Gulf of Lion/ })
    .first()
    .click();
  await expect(page.getByText("Expedition unavailable")).toBeVisible();
  await expect(page.locator(".terrainScene")).toHaveCount(0);
});
test.describe("touch world", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });
  test("flat map, polar coordinate search and reset work at phone width", async ({
    page,
  }) => {
    await page.goto("/?explore=world");
    await page.getByRole("button", { name: "Origins" }).tap();
    await page.locator(".map canvas").tap();
    await expect(page.locator(".terrainScene")).toBeVisible();
    await page.getByRole("button", { name: /Expeditions/ }).tap();
    const input = page.getByLabel("Find a seafloor feature");
    await input.fill("90, 180");
    await page.getByRole("button", { name: /90.000° N/ }).tap();
    await expect(page.locator(".terrainScene")).toContainText("90.000° N");
    await page.getByRole("button", { name: "Reset terrain view" }).tap();
    expect(
      await page
        .locator(".terrainScene")
        .evaluate((n) => n.scrollWidth <= n.clientWidth),
    ).toBe(true);
  });
});

test("zoom transitions between relief, source mask and local terrain never load regional observations", async ({
  page,
}) => {
  const packs: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".bin")) packs.push(r.url());
  });
  await page.goto("/?explore=world&layer=Relief");
  await expect(page.getByLabel("Find a seafloor feature")).toBeVisible();
  const map = page.getByLabel(/World map/);
  for (let i = 0; i < 6; i++) await map.press("+");
  await map.press("ArrowRight");
  await page.getByRole("button", { name: "Origins" }).click();
  await map.press("Enter");
  await expect(page.locator(".terrainTitle")).toHaveText(/· [1-9]\d*\.\d+° E/);
  await page.getByRole("button", { name: "Relief" }).click();
  await map.press("-");
  await map.press("Enter");
  await expect(page.locator(".terrainTitle")).toContainText("0.000° E");
  expect(packs).toHaveLength(2);
  await page.goto("/?explore=world&layer=Terrain&at=91,0");
  await expect(page.getByText("Invalid world coordinates")).toBeVisible();
});

test("corrupt habitat and legend recover separately on the same species and snapshot", async ({
  page,
}) => {
  await page.goto("/?explore=lion&taxon=1");
  await expect(page.getByText("Taxonomic source")).toBeVisible();
  await expect(page.locator(".mapstatus")).toHaveCount(0);
  const damage = () =>
    page.route(
      "**/life/*.png",
      (route) => route.fulfill({ body: "bad bytes" }),
      { times: 1 },
    );
  await damage();
  await page.getByRole("button", { name: "Habitat", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Habitat unavailable");
  const pinned = page.url();
  await page.getByRole("button", { name: "Retry map" }).press("Enter");
  await expect(page.locator(".mapstatus")).toHaveCount(0);
  await expect(page.locator(".map canvas")).toBeFocused();
  await damage();
  await page.getByText("Predicted habitats · Key").click();
  await expect(page.getByRole("alert")).toContainText("Legend unavailable");
  await page.getByRole("button", { name: "Retry legend" }).press("Enter");
  await expect(page.getByAltText(/MSFD/)).toBeVisible();
  await expect(page).toHaveURL(pinned);
  await expect(page.getByText("Taxonomic source")).toBeVisible();
});

test("mobile field guide shields the map and returns keyboard focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/?explore=monterey&through=2000");
  const trigger = page.getByRole("button", { name: /Field guide/ });
  await trigger.press("Enter");
  const close = page.getByRole("button", { name: "Close guide" });
  await expect(close).toBeFocused();
  await expect(page.locator(".lifeStage")).toHaveAttribute("inert", "");
  await close.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel("Observation year")).toHaveValue("2000");
});

test("a failed relief request can retry without resetting observation year", async ({
  page,
}) => {
  await page.route("**/life/*.png", (r) => r.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto("/?explore=monterey&through=2000");
  await expect(page.getByRole("alert")).toContainText("Relief unavailable");
  await page.getByRole("button", { name: "Retry map" }).click();
  await expect(page.locator(".mapstatus")).toHaveCount(0);
  await expect(page.getByLabel("Observation year")).toHaveValue("2000");
  await expect(page.locator(".timeStats b")).toHaveText(["3", "2"]);
});

test("failed overlays never leave a misleading key, and a delayed response cannot replace relief", async ({
  page,
}) => {
  await page.goto("/?explore=lion");
  await expect(page.getByText("Observed marine life")).toBeVisible();
  let unblock!: () => void;
  const pending = new Promise<void>((resolve) => {
    unblock = resolve;
  });
  await page.route(
    "**/life/*.png",
    async (r) => {
      await pending;
      await r.fallback();
    },
    { times: 1 },
  );
  await page.getByText("Habitat", { exact: true }).click();
  await expect(page.getByText("Loading layer…")).toBeVisible();
  await expect(page.getByText("Predicted habitats · Key")).not.toBeVisible();
  await page.getByText("Confidence", { exact: true }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByText("Model confidence")).not.toBeVisible();
  await page.getByText("Relief", { exact: true }).click();
  unblock();
  await expect(page.getByText("Observed marine life")).toBeVisible();
  await expect(page.locator(".mapstatus")).toHaveCount(0);
});

test("an empty snapshot never loads the latest field guide", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/latest.json")) requests.push(r.url());
  });
  await page.goto("/?explore=lion&snapshot=");
  await expect(page.getByText("Expedition unavailable")).toBeVisible();
  expect(requests).toEqual([]);
});

test("guided flight pauses on the canyon and can be scrubbed and cancelled", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#world");
  const earth = page.getByLabel(/^Earth\. Drag/);
  const inspect = page.getByRole("link", { name: "Inspect terrain" });
  await expect(inspect).toBeVisible({ timeout: 15000 });
  await earth.press("ArrowRight");
  await expect(inspect).not.toHaveAttribute("href", /at=30.000000,-9.000000/);
  await earth.press("Home");
  await expect(inspect).toHaveAttribute("href", /at=30.000000,-9.000000/);
  await page.getByRole("button", { name: "Full descent" }).press("Enter");
  const range = page.getByLabel("Flight progress");
  await expect(range).toHaveValue("1000");
  await expect(page.getByText("Coral · 310 m")).toBeVisible();
  await range.press("Home");
  await expect(range).toHaveValue("0");
  await page.getByRole("button", { name: "Gulf", exact: true }).click();
  await expect(range).toHaveValue("620");
  await page.getByText("Cancel flight").click();
  await expect(earth).toBeFocused();
  await page.getByRole("button", { name: "Fly to canyon" }).click();
  await page.getByRole("link", { name: "Skip flight" }).click();
  await expect(page.getByText("Practice observation")).toBeVisible();
});
test("disabled WebGL preserves the basic globe and a direct route to the story", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...args: unknown[]) {
        return kind === "webgl2"
          ? null
          : Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  await page.goto("/#world");
  await expect(page.getByText(/Detailed flight unavailable/)).toBeVisible();
  await expect(page.getByLabel(/^Ocean globe/)).toBeVisible();
  await page.getByRole("link", { name: "Fly to canyon" }).click();
  await expect(page.getByText("Practice observation")).toBeVisible();
});
test.describe("touch planet", () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 740 } });
  test("tap changes the terrain target and a paused flight can restart", async ({
    page,
  }) => {
    await page.goto("/#world");
    const link = page.getByRole("link", { name: "Inspect terrain" });
    await expect(link).toBeVisible({ timeout: 15000 });
    const original = await link.getAttribute("href");
    await page
      .getByLabel(/^Earth\. Drag/)
      .tap({ position: { x: 140, y: 276 } });
    expect(await link.getAttribute("href")).not.toEqual(original);
    await page.getByRole("button", { name: "Zoom in", exact: true }).tap();
    await page.getByRole("button", { name: "Full descent" }).tap();
    await page.getByRole("button", { name: "Pause flight" }).tap();
    await page.getByRole("button", { name: "Canyon", exact: true }).tap();
    await page.getByRole("button", { name: "Resume flight" }).tap();
    await expect(page.getByLabel("Illustrative depth in metres")).toBeVisible();
  });
});

test("evidence globe keeps missing species data distinct from unlisted cells", async ({
  page,
}) => {
  await page.goto("/#coverage");
  const card = page.getByRole("region", { name: "Ocean evidence" });
  await expect(card).toContainText("Synthetic practice", { timeout: 15000 });
  await expect(card).toContainText("7 records");
  await expect(card).toContainText("Land · TID 0");
  await page.getByLabel(/^Earth. Drag/).press("ArrowRight");
  await expect(card).toContainText("No records");
  await card.getByRole("button", { name: "Find records" }).press("Enter");
  await expect(card.locator(".covCount")).toContainText("7 records");
  await card.getByLabel("Species on the globe").selectOption("109921");
  await expect(card.getByRole("alert")).toContainText(
    "Species grid unavailable",
  );
  await expect(card.locator(".covCount")).toHaveCount(0);
  await expect(card).toContainText("Land · TID 0");
  await card.getByLabel("Species on the globe").selectOption("135209");
  await card.getByLabel(/Seabed sources/).uncheck();
  await expect(card.locator(".covKey")).toHaveCount(0);
  await card.getByRole("link", { name: /Globe/ }).click();
  await expect(
    page.getByRole("button", { name: "Full descent" }),
  ).toBeVisible();
});

test("documentary chapters wait for playback, expose sources and return from exploration", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#ocean");
  const start = page.getByRole("button", { name: "Watch journey" });
  await expect(start).toBeVisible();
  await expect(
    page.getByRole("slider", { name: "Documentary time" }),
  ).toHaveCount(0);
  await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1", {
    timeout: 15000,
  });
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await start.press("Enter");
  const clock = page.getByRole("slider", { name: "Documentary time" });
  await expect.poll(() => clock.inputValue()).not.toBe("0");
  await page.getByLabel("Pause documentary").press("Enter");
  await page.getByLabel("Chapter 04 Coral").press("Enter");
  await expect(clock).toHaveValue("34.5");
  await page.getByRole("button", { name: "Science behind this scene" }).click();
  await expect(page.locator(".proofTag")).toHaveText("Practice");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Explore here" }).click();
  await expect(page).toHaveURL(/#deep$/);
  await page.goBack();
  await expect(clock).toHaveValue("34.5");
  await expect(page.getByLabel("Resume documentary")).toBeVisible();
  await page.getByRole("link", { name: "Explore here" }).click();
  await page.setViewportSize({ width: 320, height: 680 });
  await page
    .getByRole("link", { name: "Return to film at 0:34" })
    .press("Enter");
  await expect(clock).toHaveValue("34.5");
  await expect(page.getByLabel("Resume documentary")).toBeVisible();
  await clock.press("End");
  await expect(
    page.getByRole("heading", { name: "Lights in the abyss" }),
  ).toBeVisible();
  await page.getByLabel("Replay documentary").click();
  await expect(page.getByRole("heading", { name: "One ocean" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
});
test("the opening can skip a missing Earth without substituting a demo map", async ({
  page,
}) => {
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.goto("/#ocean");
  await expect(page.getByRole("alert")).toContainText("Scene unavailable");
  await page.getByLabel("Chapter 03 Descent").click();
  await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("the film only loads global relief and retires its GPU contexts across cuts", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  let requests = 0;
  page.on("request", (r) => {
    if (/\/life\/.*\.png$/.test(r.url())) requests++;
  });
  await page.goto("/#ocean");
  const ready = () =>
    expect(page.locator(".filmImage")).toHaveCSS("opacity", "1", {
      timeout: 15000,
    });
  await ready();
  expect(requests).toBe(1);
  for (const name of ["Chapter 04 Coral", "Chapter 01 Orbit"]) {
    const previous = await page
      .locator(".filmImage canvas")
      .evaluateHandle((el) => (el as HTMLCanvasElement).getContext("webgl2"));
    await page.getByLabel(name).click();
    await ready();
    await expect
      .poll(() => previous.evaluate((gl) => gl?.isContextLost()))
      .toBe(true);
    await previous.dispose();
  }
  expect(requests).toBe(2);
  await page.getByText("Explore here").click();
  await expect(page.locator(".earthGL")).toHaveAttribute("tabindex", "0", {
    timeout: 15000,
  });
  expect(requests).toBe(5);
});

test.describe("Still mode", () => {
  test.use({
    viewport: { width: 360, height: 740 },
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
  });
  test("no WebGL follows the verified film into illustrated stops and back", async ({
    page,
  }) => {
    const imports: string[] = [];
    page.on("request", (r) => {
      if (/\/(biomeSea|canyonDeep|canyon)\.ts/.test(r.url()))
        imports.push(r.url());
    });
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
        value: function (kind: string, ...args: unknown[]) {
          return kind === "webgl2"
            ? null
            : Reflect.apply(original, this, [kind, ...args]);
        },
      });
    });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("/#ocean");
    await expect(page.locator(".filmEarth canvas")).toBeVisible();
    await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1");
    const globe = await page.locator(".filmEarth canvas").boundingBox();
    expect(globe?.width).toBeCloseTo(globe?.height ?? 0, 0);
    await button("Chapter 02 Reef").tap();
    await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1");
    await page.getByText("Explore here").tap();
    await button("Next stop").tap();
    await expect(page.locator(".diveText h2")).toHaveText("Table garden");
    await expect(page.locator(".stillFrame")).toHaveJSProperty(
      "naturalWidth",
      1440,
    );
    await expect(button("Free swim")).toHaveCount(0);
    await expect(button("Take photo")).toHaveCount(0);
    await button("Science behind this scene").tap();
    await expect(page.locator(".scienceSheet[open]")).toContainText(
      "Table garden",
    );
    await page.keyboard.press("Escape");
    await button("Expedition journal").tap();
    await expect(page.locator(".logTrail")).toContainText("Table garden");
    await page.keyboard.press("Escape");
    await page.getByRole("link", { name: "Return to film at 0:14" }).tap();
    await expect(page.getByLabel("Documentary time")).toHaveValue("14.5");
    await button("Chapter 04 Coral").tap();
    await page.getByText("Explore here").tap();
    await expect(page.locator(".deepStory h1")).toHaveText("Practice coral");
    await expect(
      page.getByRole("link", { name: "View record" }),
    ).toHaveAttribute("href", /id=1&/);
    await page.getByRole("link", { name: "Encounters" }).tap();
    await expect(page.locator(".stillFrame")).toBeVisible();
    await expect(page.locator(".reefCopy")).toContainText(
      "Practice observation",
    );
    expect(imports).toEqual([]);
    expect(
      await page.evaluate(() => localStorage.getItem("seawatch:still-mode")),
    ).toBeNull();
  });
  test("keyboard choice persists and switching back keeps the chapter and stop", async ({
    page,
  }) => {
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("/#arctic");
    await expect(button("Free swim")).toBeVisible({ timeout: 15000 });
    await button("Menu").press("Enter");
    await button("Still mode").press("Enter");
    await expect(button("Still mode")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await page.reload();
    await expect(page.locator(".stillFrame")).toBeVisible();
    await button("Next stop").press("Enter");
    await button("Expedition journal").click();
    await page.getByLabel("Dive notes").fill("Light through ice");
    await page.keyboard.press("Escape");
    await button("Menu").press("Enter");
    await button("Still mode").press("Enter");
    await page.keyboard.press("Escape");
    await expect(button("Free swim")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".diveText h2")).toHaveText("Frozen cathedral");
    await expect(page.locator(".stillFrame")).toHaveCount(0);
    await button("Expedition journal").click();
    await expect(page.getByLabel("Dive notes")).toHaveValue(
      "Light through ice",
    );
  });
  test("film time freezes across a simulated two-hour background interruption", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("seawatch:still-mode", "on"),
    );
    await page.clock.install();
    await page.goto("/#ocean");
    await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1");
    await page.getByLabel("Watch journey").press("Enter");
    const time = page.getByLabel("Documentary time");
    await expect.poll(() => time.inputValue()).not.toBe("0");
    const hidden = async (value: boolean) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: h,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, value);
    await hidden(true);
    const before = await time.inputValue();
    await page.clock.fastForward(2 * 60 * 60 * 1000);
    await expect(time).toHaveValue(before);
    await hidden(false);
    await expect.poll(() => time.inputValue()).not.toBe(before);
    await page.getByLabel("Pause documentary").click();
    expect(Number(await time.inputValue())).toBeLessThan(10);
  });
  test("unavailable still art and missing globe data remain explicit", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("seawatch:still-mode", "on"),
    );
    await page.route("**/life/latest.json", (r) => r.abort());
    await page.goto("/#ocean");
    await expect(page.getByRole("alert")).toContainText("Scene unavailable");
    await page.route("**/stills/lagoon0.webp", (r) => r.abort());
    await page.goto("/#lagoon");
    await expect(page.getByRole("alert")).toContainText(
      "Illustration unavailable",
    );
    await page.getByRole("button", { name: "Next stop" }).tap();
    await expect(page.locator(".stillFrame")).toHaveJSProperty(
      "naturalWidth",
      1440,
    );
  });
});

test("first dive connects inspection, evidence and a single journal chapter by keyboard", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#ocean");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page
    .getByRole("link", { name: "First dive", exact: true })
    .press("Enter");
  await expect(
    page.getByRole("heading", { name: "Meet the coral" }),
  ).toBeFocused();
  await expect(button("Look closer")).toBeEnabled({ timeout: 15000 });
  await button("Look closer").press("Enter");
  await expect(page.locator(".firstDive")).toContainText(
    "synthetic observations",
  );
  await button("Read survey evidence").press("Enter");
  await expect(page.locator(".proofTag")).toHaveText("Practice");
  await page.keyboard.press("Escape");
  await expect(button("Open dive journal")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".logBook")).toContainText("Practice observation");
  await page.getByLabel("Dive notes").fill("Tiny cups at the tips");
  await button("Finish first dive").press("Enter");
  await expect(button("Keep exploring")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#reef$/);
  await button("Expedition journal").click();
  await expect(page.locator(".logPages option")).toHaveCount(1);
  await expect(page.getByLabel("Dive notes")).toHaveValue(
    "Tiny cups at the tips",
  );
  await expect(button("Finish first dive")).toHaveCount(0);
});

test.describe("first dive on a small touch screen", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true });
  test("still mode offers the same evidence and an optional note", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("seawatch:still-mode", "on"),
    );
    await page.goto("/#ocean");
    const tap = async (name: string) =>
      page.getByRole("button", { name, exact: true }).tap();
    await page.getByRole("link", { name: "First dive", exact: true }).tap();
    await expect(page.locator(".reefCanvas")).toHaveCount(0);
    await tap("Look closer");
    await tap("Read survey evidence");
    await tap("Return to scene");
    await tap("Open dive journal");
    await page.keyboard.press("Escape");
    await tap("Open dive journal");
    await expect(
      page.getByRole("button", { name: "Finish first dive" }),
    ).toBeInViewport({ ratio: 1 });
    await tap("Finish first dive");
    await expect(
      page.getByRole("heading", { name: "Dive complete" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Explore the globe" }).tap();
    await expect(page).toHaveURL(/#world$/);
    await page.goto("/#first-dive");
    await tap("Exit guide");
    await expect(page).toHaveURL(/#reef$/);
    await expect(page.locator(".firstDive")).toHaveCount(0);
  });
});

test("first dive never substitutes an older chapter after deletion", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("seawatch:still-mode", "on"),
  );
  await page.goto("/#reef");
  await page.getByRole("button", { name: "Expedition journal" }).click();
  await page.getByLabel("Dive notes").fill("An older chapter");
  await page.getByRole("button", { name: "Close journal" }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Expedition journal" }),
  ).toBeVisible();
  await page.evaluate(() => (location.hash = "first-dive"));
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Look closer");
  await click("Read survey evidence");
  await click("Return to scene");
  await click("Open dive journal");
  await expect(page.locator(".logPages option")).toHaveCount(2);
  await click("Delete chapter");
  await click("Delete");
  await expect(page.getByLabel("Dive notes")).toHaveValue("An older chapter");
  await click("Close journal");
  await click("Open dive journal");
  await expect(page.locator(".firstDive")).toContainText(
    "This chapter is unavailable",
  );
  await expect(page.locator(".logBook")).not.toBeVisible();
  await click("Exit guide");
  await expect(page).toHaveURL(/#reef$/);
});

test("first dive stays readable through rotation and a short editing viewport", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("seawatch:still-mode", "on"),
  );
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/#first-dive");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  async function audit() {
    const results = await new AxeBuilder({ page }).analyze();
    expect(
      results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
  await button("Look closer").click();
  await expect(page.locator(".firstDive")).toBeInViewport({ ratio: 1 });
  const rect = await page.locator(".firstDive").boundingBox();
  expect(rect?.y).toBeGreaterThan(512);
  await audit();
  await button("Read survey evidence").click();
  await audit();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 320, height: 568 });
  await button("Open dive journal").click();
  await audit();
  const notes = page.getByLabel("Dive notes");
  await notes.fill("Bright cups");
  await page.setViewportSize({ width: 320, height: 300 });
  await expect(notes).toBeInViewport({ ratio: 1 });
  await expect
    .poll(
      async () =>
        await notes.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return document.elementFromPoint(rect.x + 10, rect.y + 10) === el;
        }),
    )
    .toBe(true);
  await page.setViewportSize({ width: 568, height: 320 });
  await button("Finish first dive").click();
  await expect(page.locator(".firstDive")).toContainText("expedition journal");
  await expect(button("Keep exploring")).toBeInViewport({ ratio: 1 });
});

test("paused reef sleeps between inputs and wakes for the camera and dialog return", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#first-dive");
  const canvas = page.locator(".reefCanvas");
  await expect(page.getByRole("button", { name: "Look closer" })).toBeEnabled({
    timeout: 15000,
  });
  const idle = () =>
    page.evaluate(async () => {
      // Use the browser's own frames as the time base, outside the app counter.
      const native = window.requestAnimationFrame;
      let count = 0;
      window.requestAnimationFrame = (callback) => {
        count++;
        return native(callback);
      };
      try {
        for (let i = 0; i < 6; i++)
          await new Promise((resolve) => native(resolve));
        return count;
      } finally {
        window.requestAnimationFrame = native;
      }
    });
  await expect.poll(idle).toBe(0);
  await canvas.press("Enter");
  const marker = page.locator(".reefMarker");
  const position = () => marker.evaluate((el) => el.style.transform);
  await expect(marker.locator("span")).toBeVisible();
  await expect.poll(idle).toBe(0);
  const initial = await position();
  await canvas.press("ArrowRight");
  await expect.poll(position).not.toEqual(initial);
  await page.getByRole("button", { name: "Read survey evidence" }).click();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect.poll(idle).toBe(0);
  const old = await position();
  await page.keyboard.press("Escape");
  await expect.poll(position).not.toEqual(old);
  await expect.poll(idle).toBe(0);
});

test("Earth opens a free swim in one action and evidence keeps the camera", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#earth-reef");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(
    page.getByRole("heading", { name: "Coral canyon" }),
  ).toBeVisible();
  await expect(page.locator(".earthMarker[data-selected=true]")).toBeVisible({
    timeout: 15000,
  });
  const scan = await new AxeBuilder({ page }).analyze();
  expect(
    scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await page
    .getByRole("link", { name: "Swim freely", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/#swim-reef$/);
  await expect(button("Practice observation")).toBeVisible({ timeout: 15000 });
  const camera = await page.locator(".reefCanvas").elementHandle();
  await button("Practice observation").press("Enter");
  await expect(page.locator(".proofTag")).toHaveText("Practice");
  await button("Keep in journal").click();
  await expect(page.locator(".scienceSheet [role=status]")).toHaveText(
    "Saved in journal",
  );
  await page.goBack();
  await expect(page.locator(".scienceSheet")).not.toBeVisible();
  await button("Practice observation").press("Enter");
  await button("Back to swimming").click();
  await expect(button("Practice observation")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Free swim" })).toBeAttached();
  const before = await page.locator(".swimGauge").innerText();
  await page.keyboard.press("e");
  await expect(page.locator(".swimGauge")).not.toHaveText(before);
  expect(await camera?.evaluate((el) => el.isConnected)).toBe(true);
  await button("Dive controls").click();
  await button("Hide controls").click();
  await button("Expedition journal").click();
  await expect(page.locator(".logPages option")).toHaveCount(1);
  await button("Close journal").click();
  await page.locator(".backEarth").click();
  await page.getByRole("link", { name: "Resume swim" }).click();
  await expect(page.locator(".swimGauge")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".swimGauge")).not.toHaveText(before);
  await button("Expedition journal").click();
  await expect(page.locator(".logPages option")).toHaveCount(1);
  await button("Close journal").click();
  await page.locator(".backEarth").click();
  await page.getByRole("link", { name: "Research", exact: true }).click();
  await button("All research tools").click();
  await expect(
    page
      .getByRole("dialog", { name: "Destinations" })
      .getByRole("link", { name: /Research atlas/ }),
  ).toBeVisible();
  await page.getByLabel("Search destinations").fill("swim");
  await expect(page.getByRole("link", { name: /Swim freely/ })).toHaveCount(6);
});

test.describe("touch Earth", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("choose a habitat and discover its regional evidence without a lesson", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const tap = async (name: string) =>
      page.getByRole("button", { name, exact: true }).tap();
    await expect(
      page.getByRole("heading", { name: "Coral gardens" }),
    ).toBeVisible();
    await page.getByRole("link", { name: /Kelp forest · Monterey/ }).tap();
    await expect(
      page.getByRole("heading", { name: "Kelp forest" }),
    ).toBeVisible();
    await page.getByRole("link", { name: /Coral gardens · Maldives/ }).tap();
    await expect(
      page.getByRole("heading", { name: "Coral gardens" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Swim freely", exact: true }).tap();
    await expect(page.locator(".discoverWater")).toBeVisible({
      timeout: 15000,
    });
    await expect(page.locator(".swimTrips")).toHaveCount(0);
    await tap("Forward");
    await tap("Dive light");
    await expect(
      page.getByRole("button", { name: "Dive light" }),
    ).toHaveAttribute("aria-pressed", "false");
    await tap("Dive light");
    await page.locator(".discoverWater").tap();
    await expect(page.locator(".proofTag")).toHaveText("Illustrated");
    await tap("Back to swimming");
    await tap("Dive controls");
    await expect(page.locator(".swimTrips")).toBeVisible();
    await tap("Hide controls");
    await page.locator(".backEarth").tap();
    await expect(
      page.getByRole("heading", { name: "Coral gardens" }),
    ).toBeVisible();
  });
});

test("Earth keeps a way into the water when globe data fails or still mode is selected", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() =>
    localStorage.setItem("seawatch:still-mode", "on"),
  );
  await page.route("**/life/latest.json", (r) => r.abort());
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("Globe unavailable");
  await expect(
    page.getByRole("link", { name: "Swim freely", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Explore stills" }),
  ).toBeInViewport({ ratio: 1 });
  await page
    .getByRole("button", { name: "Still mode · Enable swimming" })
    .click();
  await page.getByRole("button", { name: "Still mode", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("link", { name: "Swim freely", exact: true }),
  ).toBeVisible();
});

test("the four ocean sections preserve a swim and a verified film return", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tab = (name: string) =>
    page
      .getByRole("navigation", { name: "SeaWatch" })
      .getByRole("link", { name, exact: true });
  await expect(page.locator(".ecosystemRail a")).toHaveCount(6);
  await page.locator(".launchSwim").press("Enter");
  await expect(page.locator(".swimGauge")).toContainText("8 m", {
    timeout: 15000,
  });
  // Each key press applies a short stroke. Reach the same upper bound even
  // when software rendering produces only a few frames during the ascent.
  await page.evaluate(() => {
    for (let i = 0; i < 14; i++) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "e" }));
    }
  });
  await expect(page.locator(".swimGauge b")).toHaveText("5 m", {
    timeout: 15000,
  });
  const depth = await page.locator(".swimGauge b").innerText();
  await page.locator(".backEarth").click();
  await tab("Watch").press("Enter");
  await page.locator(".filmTile").first().click();
  const archive = page.getByRole("dialog", { name: "Expedition archive" });
  await expect(archive).toContainText("Synthetic exercise");
  await page.goBack();
  await expect(archive).not.toBeVisible();
  await page.goForward();
  await expect(archive).toBeVisible();
  await page.getByRole("button", { name: "Close expedition archive" }).click();
  await expect(page).not.toHaveURL(/study=rov/);
  await tab("Research").click();
  await expect(page.locator(".questionTile")).toHaveCount(6);
  await tab("Journal").click();
  await page.locator(".resumeCard").click();
  await expect(page.locator(".swimGauge b")).toHaveText(depth, {
    timeout: 15000,
  });
});
