import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  // Concurrent WebGL contexts contend for the same software renderer on CI.
  workers: 1,
  use: { baseURL: "http://127.0.0.1:4189", trace: "retain-on-failure" },
  webServer: {
    command:
      "python3 -m pipelines.seawatch --fixture && python3 -m pipelines.seawatch.dive --fixture && python3 -m pipelines.seawatch.vents --fixture && python3 -m pipelines.seawatch.reef --fixture && python3 -m pipelines.seawatch.regions --fixture && python3 -m pipelines.seawatch.tracks --fixture && python3 -m pipelines.seawatch.footage --fixture && python3 -m pipelines.seawatch.voyages --fixture && SYNTHETIC=1 pnpm dev --host 127.0.0.1 --port 4189 --strictPort",
    url: "http://127.0.0.1:4189",
  },
});
