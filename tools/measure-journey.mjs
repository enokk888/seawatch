// Run against the local production preview. No device-independent timing limits.
import { chromium, expect } from "@playwright/test";
const motion = process.argv[2] === "motion";
const rounds = motion ? 1 : Number(process.argv[2] ?? 3);
if (!Number.isInteger(rounds) || rounds < 1)
  throw Error("Expected a positive round count");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: motion
      ? { width: 1600, height: 900 }
      : { width: 1366, height: 768 },
    reducedMotion: motion ? "no-preference" : "reduce",
  });
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/too many active webgl|shader error/i.test(m.text()))
      errors.push(m.text());
  });
  if (motion) {
    await page.goto("http://127.0.0.1:4195/#lagoon");
    await expect(
      page.getByRole("button", { name: "Pause motion" }).first(),
    ).toBeVisible({ timeout: 15000 });
    console.log(
      "Lagoon animation frame intervals (ms)",
      await page.locator("canvas.habitatWater").evaluate(async (el) => {
        const intervals = [],
          start = performance.now();
        let last = start;
        await new Promise((resolve) =>
          requestAnimationFrame(function tick(t) {
            if (t - start > 4000) intervals.push(t - last);
            last = t;
            if (t - start > 15000) resolve();
            else requestAnimationFrame(tick);
          }),
        );
        intervals.sort((a, b) => a - b);
        return {
          frames: intervals.length,
          width: el.width,
          height: el.height,
          median: intervals[intervals.length >> 1],
          p95: intervals[Math.floor(intervals.length * 0.95)],
          max: intervals.at(-1),
        };
      }),
    );
  } else {
    await page.addInitScript(() => {
      const seen = new WeakSet();
      const original = HTMLCanvasElement.prototype.getContext;
      window.gpu = { opened: 0, lost: 0 };
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const result = original.apply(this, args);
        if (args[0] === "webgl2" && result && !seen.has(result)) {
          seen.add(result);
          window.gpu.opened++;
          this.addEventListener("webglcontextlost", () => window.gpu.lost++);
        }
        return result;
      };
    });
    const ready = async () =>
      await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1", {
        timeout: 20000,
      });
    await page.goto("http://127.0.0.1:4195/#ocean");
    await ready();
    console.log(
      "Opening",
      await page.evaluate(() => ({
        ms: Math.round(performance.now()),
        earthImageBytes: performance
          .getEntriesByType("resource")
          .filter((e) => /\/life\/.*\.(jpg|png)$/.test(e.name))
          .reduce((sum, e) => sum + e.decodedBodySize, 0),
      })),
    );
    for (let r = 1; r <= rounds; r++) {
      const start = Date.now();
      for (const name of ["Reef", "Coral", "Vents", "Abyss", "Orbit"]) {
        await page
          .getByRole("button", { name: new RegExp("Chapter 0. " + name) })
          .click();
        await ready();
        if (name === "Coral") {
          await page.getByText("Explore here").click();
          await expect(page.locator(".deepStory output")).toHaveText(/\d+ m/);
          await page.getByRole("link", { name: /Return to film/ }).click();
          await ready();
        }
      }
      await cdp.send("HeapProfiler.collectGarbage");
      const heap = await cdp.send("Runtime.getHeapUsage");
      console.log({
        round: r,
        ms: Date.now() - start,
        heapMiB: +(heap.usedSize / 1048576).toFixed(1),
        ...(await page.evaluate(() => window.gpu)),
      });
    }
    await expect
      .poll(() => page.evaluate(() => window.gpu.opened - window.gpu.lost))
      .toBe(1);
  }
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
