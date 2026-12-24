// Compare builds on one machine with the same viewport and software/hardware driver.
import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({
  headless: !process.argv.includes("--headed"),
  args: ["--disable-audio-output"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/shader error|too many active webgl/i.test(m.text()))
      errors.push(m.text());
  });
  const hover = process.argv.includes("--hover");
  for (const site of hover
    ? ["lagoon", "kelp"]
    : ["lagoon", "kelp", "abyss", "reef"]) {
    await page.goto(
      "http://127.0.0.1:" + (process.argv[2] || 4195) + "/#swim-" + site,
    );
    await page.locator(".discoverWater").waitFor({ timeout: 30000 });
    await page.mouse.move(640, 450);
    if (!hover) await page.keyboard.down("w");
    const result = await page
      .locator("canvas.habitatWater,canvas.reefCanvas")
      .evaluate(async (el) => {
        const gl = el.getContext("webgl2"),
          start = performance.now(),
          samples = [];
        if (!gl) throw Error("No WebGL 2 context");
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        const driver = info
          ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
          : "unavailable";
        // Track the scene clear as a submission, independent of RAF callbacks.
        const clear = gl.clear,
          bind = gl.bindFramebuffer;
        let target = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
        let shadowPasses = 0;
        gl.bindFramebuffer = function (kind, next) {
          if (kind !== gl.READ_FRAMEBUFFER) target = next;
          return bind.call(this, kind, next);
        };
        let submitted = 0;
        gl.clear = function (mask) {
          if (performance.now() - start > 4000 && mask & gl.COLOR_BUFFER_BIT) {
            if (target) shadowPasses++;
            else submitted++;
          }
          return clear.call(this, mask);
        };
        let last = start;
        await new Promise((resolve) =>
          requestAnimationFrame(function tick(t) {
            if (t - start > 4000) samples.push(t - last);
            last = t;
            if (t - start < 16000) requestAnimationFrame(tick);
            else resolve();
          }),
        );
        gl.clear = clear;
        gl.bindFramebuffer = bind;
        samples.sort((a, b) => a - b);
        return {
          driver,
          submitted,
          shadowPasses,
          callbacks: samples.length,
          medianMs: Math.round(samples[Math.floor(samples.length / 2)]),
          p95Ms: Math.round(samples[Math.floor(samples.length * 0.95)]),
          width: gl.drawingBufferWidth,
          height: gl.drawingBufferHeight,
        };
      });
    if (!hover) await page.keyboard.up("w");
    if (hover) expect(result.shadowPasses).toBeGreaterThan(0);
    expect(result.submitted).toBeGreaterThan(0);
    console.log(site, JSON.stringify(result));
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
