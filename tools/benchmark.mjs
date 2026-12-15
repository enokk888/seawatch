// Local production preview only. No external traffic or account is required.
import { chromium } from "@playwright/test";
import { preview } from "vite";
const server = await preview({
  root: "apps/web",
  preview: { host: "127.0.0.1", port: 4191, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 80,
    downloadThroughput: 1250000,
    uploadThroughput: 1250000,
  });
  const paint = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(performance.now())),
          ),
        ),
    );
  const start = async () => {
    await page.goto("http://127.0.0.1:4191/");
    await page.locator("canvas").waitFor();
    return Math.round(await paint());
  };
  const coldMs = await start();
  const bytes = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .reduce((n, r) => n + r.transferSize, 0),
  );
  const warmMs = await start();
  const filters = [];
  let peak = 0;
  for (let i = 0; i < 30; i++) {
    const before = await page.evaluate(() => performance.now());
    await page
      .getByLabel("Observation depth")
      .selectOption(i % 2 ? "all" : "mid");
    filters.push((await paint()) - before);
    peak = Math.max(peak, (await cdp.send("Runtime.getHeapUsage")).usedSize);
  }
  const fps = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const canvas = document.querySelector("canvas");
        const start = performance.now();
        let frame = 0;
        const tick = (now) => {
          canvas.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: frame % 20 < 10 ? "ArrowLeft" : "ArrowRight",
              bubbles: true,
            }),
          );
          if (++frame < 90) requestAnimationFrame(tick);
          else resolve(Math.round((frame * 1000) / (now - start)));
        };
        requestAnimationFrame(tick);
      }),
  );
  console.log({
    browser: browser.version(),
    coldMs,
    warmMs,
    bytes,
    filterP95Ms: Math.round(filters.sort((a, b) => a - b)[28]),
    sampledHeapMB: Math.round(peak / 1e6),
    fps,
  });
} finally {
  await browser?.close();
  await server.close();
}
