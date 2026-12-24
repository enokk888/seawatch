import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { createHash } from "node:crypto";
test.beforeEach(async ({ page }) => {
  const assets = new Map<string, Buffer>();
  const store = (b: Buffer, ext: string) => {
    const file = `${createHash("sha256").update(b).digest("hex")}.${ext}`;
    assets.set(file, b);
    return file;
  };
  const pixel = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  // Silent PCM keeps the unmute test inaudible, including on developer machines.
  const bytes = Buffer.alloc(720044);
  bytes.write("RIFF");
  bytes.write("WAVEfmt ", 8);
  bytes.write("data", 36);
  for (const [p, n] of [
    [4, 720036],
    [16, 16],
    [24, 24000],
    [28, 48000],
    [40, 720000],
  ])
    bytes.writeUInt32LE(n, p);
  for (const [p, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    bytes.writeUInt16LE(n, p);
  const revision = "f".repeat(40);
  const clip = {
    seconds: 15,
    rate: 24000,
    sourceRate: 64000,
    gainDb: 0,
    offset: 10,
    start: "2020-04-01T00:00:10.000Z",
    license: "CC BY 4.0",
    sha256: "f".repeat(64),
    description: "Silent synthetic test",
    original: "demo.flac",
    source: `https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/resolve/${revision}/train_2020/demo.flac`,
    spectrum: store(pixel, "png"),
    wav: store(bytes, "wav"),
  };
  const station = {
    name: "Test Shelf",
    id: "shelf",
    lat: 49,
    lon: -126,
    depth: 200,
    instrument: "Test hydrophone",
    deployed: "2019-03-01",
    doi: "10.34943/11111111-0000-0000-0000-000000000000",
    clip,
  };
  const file = store(
    Buffer.from(
      JSON.stringify({
        version: 1,
        synthetic: true,
        revision,
        coast: store(pixel, "jpg"),
        stations: [
          station,
          {
            ...station,
            id: "slope",
            name: "Test Slope",
            lon: -124,
            clip: null,
            depth: null,
          },
        ],
      }),
    ),
    "json",
  );
  assets.set("latest.json", Buffer.from(JSON.stringify({ file })));
  await page.route("**/sound/*", (r) => {
    const u = new URL(r.request().url());
    if (!u.pathname.startsWith("/sound/")) return r.continue();
    const b = assets.get(u.pathname.split("/").pop() || "");
    return r.fulfill({ status: b ? 200 : 404, body: b });
  });
});
test("opt-in, seek, keyboard mute and station changes preserve audio privacy", async ({
  page,
}) => {
  await page.goto("/?view=sound");
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  const a = page.locator("audio");
  const play = page.getByRole("button", { name: "Play", exact: true });
  await expect(play).toBeEnabled();
  await expect(a).toHaveJSProperty("paused", true);
  await expect(a).toHaveJSProperty("muted", true);
  await play.press("Enter");
  await expect(a).toHaveJSProperty("paused", false);
  await page.getByRole("button", { name: "Pause" }).press("Space");
  await page.getByRole("slider").press("Home");
  await page.getByRole("slider").press("ArrowRight");
  await expect
    .poll(() => a.evaluate((n) => (n as HTMLAudioElement).currentTime))
    .toBeCloseTo(0.1);
  await page.getByRole("button", { name: "Unmute" }).press("Enter");
  await expect(a).toHaveJSProperty("muted", false);
  await expect(a).toHaveJSProperty("paused", true);
  await play.click();
  const old = await a.elementHandle();
  await page.getByRole("button", { name: "Map · Test Slope" }).click();
  await expect
    .poll(() =>
      old?.evaluate(
        (n) => n instanceof HTMLAudioElement && n.paused && n.muted,
      ),
    )
    .toBe(true);
  await expect(a).toHaveCount(0);
  await expect(page).toHaveURL(/snapshot=\w+&station=slope/);
  await page.reload();
  await expect(page.getByText("Station metadata only")).toBeVisible();
  await page.getByRole("button", { name: "Map · Test Shelf" }).click();
  await expect(play).toBeEnabled();
  await expect(a).toHaveJSProperty("muted", true);
  await expect(a).toHaveJSProperty("paused", true);
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
});
test("corrupt audio never plays and does not erase the spectrogram or credits", async ({
  page,
}) => {
  await page.route("**/sound/*.wav", (r) => r.fulfill({ body: "corrupt" }));
  await page.goto("/?view=sound");
  await expect(page.getByRole("status")).toContainText("Audio unavailable");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeDisabled();
  await expect(page.locator(".acPlot img")).toBeVisible();
  await expect(page.getByText("CC BY 4.0")).toBeVisible();
});
test("a missing pinned snapshot never falls forward to another station", async ({
  page,
}) => {
  await page.goto(`/?view=sound&snapshot=${"a".repeat(64)}`);
  await expect(page.getByText("Sound map unavailable")).toBeVisible();
  await expect(page.locator("audio")).toHaveCount(0);
});
test.describe("phone", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });
  test("station list stays operable if both images are missing", async ({
    page,
  }) => {
    await page.route("**/sound/*.{jpg,png}", (r) => r.fulfill({ status: 404 }));
    await page.goto("/?view=sound");
    await expect(page.getByText(/Map unavailable/)).toBeVisible();
    await page.getByRole("button", { name: /Test Shelf/ }).tap();
    await expect(page.getByText("Spectrogram unavailable")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Play", exact: true }),
    ).toBeInViewport();
    expect(
      await page
        .locator(".acoustic")
        .evaluate((n) => n.scrollWidth <= n.clientWidth),
    ).toBe(true);
  });
});
