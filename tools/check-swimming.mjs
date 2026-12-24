// Run against the local production preview with the verified survey installed.
import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (/shader error|too many active webgl/i.test(message.text()))
      errors.push(message.text());
  });
  page.setDefaultTimeout(20000);
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("http://127.0.0.1:4195/");
  for (const title of [
    "Coral gardens",
    "Kelp forest",
    "Under the ice",
    "Volcanic vents",
    "Abyssal plain",
    "Coral canyon",
  ]) {
    const canyon = title === "Coral canyon";
    if (title !== "Coral gardens") {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator(".nextWater").tap();
    }
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".earthMarker[data-selected=true]")).toHaveCount(
      1,
      { timeout: 15000 },
    );
    await page.getByRole("link", { name: "Swim freely", exact: true }).tap();
    await page.locator(".discoverWater").tap();
    await expect(page.locator(".proofTag")).toHaveText(
      canyon ? "Observed" : "Illustrated",
    );
    if (canyon) {
      for (const fact of ["2008-11-06", "258 m", "Madrepora oculata"]) {
        await expect(page.locator(".scienceSheet")).toContainText(fact);
      }
    }
    await button("Back to swimming").tap();
    await button("Forward").tap();
    await page.locator(".backEarth").tap();
    await expect(page.getByRole("link", { name: "Resume swim" })).toBeVisible({
      timeout: 15000,
    });
    console.log("Swim and evidence passed", title);
  }
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
