import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://127.0.0.1:4189", trace: "retain-on-failure" },
  webServer: {
    command:
      "python3 -m pipelines.seawatch --fixture && python3 -m pipelines.seawatch.dive --fixture && python3 -m pipelines.seawatch.vents --fixture && python3 -m pipelines.seawatch.reef --fixture && python3 -m pipelines.seawatch.regions --fixture && SYNTHETIC=1 pnpm dev --host 127.0.0.1 --port 4189 --strictPort",
    url: "http://127.0.0.1:4189",
  },
});
