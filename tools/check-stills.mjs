// Start the production preview on port 4195 after importing the real releases.
import { chromium, webkit, expect } from "@playwright/test";
const rounds = Number(process.argv[2] ?? 1);
if (!Number.isInteger(rounds) || rounds < 1)
  throw Error("Expected a positive round count");
const base = "http://127.0.0.1:4195/";
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (r) => {
      if (/\/(biomeSea|canyonDeep|canyon-three)-.*\.js/.test(r.url()))
        errors.push(r.url());
    });
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      window.attempts = 0;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (kind === "webgl2") {
          window.attempts++;
          return null;
        }
        return get.call(this, kind, ...args);
      };
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const ready = async () =>
      await expect(page.locator(".filmImage")).toHaveCSS("opacity", "1");
    const pictures = new Set();
    async function checkArt() {
      const image = page.locator(".stillFrame");
      await expect(image).toHaveJSProperty("naturalWidth", 1440);
      pictures.add(await image.getAttribute("src"));
    }
    await page.goto(base + "#ocean");
    await ready();
    await expect(page.locator(".filmEarth canvas")).toBeVisible();
    for (let i = 0; i < rounds; i++) {
      for (const name of [
        "Reef",
        "Descent",
        "Coral",
        "Vents",
        "Abyss",
        "Orbit",
      ]) {
        await page
          .getByRole("button", { name: new RegExp("Chapter 0. " + name) })
          .tap();
        await ready();
        if (name === "Descent" || name === "Orbit") continue;
        await checkArt();
        await page.getByText("Explore here").tap();
        if (name === "Coral") {
          await expect(page.locator(".deepStory output")).toHaveText("258 m");
          const stops = page.locator(".deepRail button");
          for (const stop of await stops.all()) {
            await stop.tap();
            await checkArt();
          }
        } else {
          await checkArt();
          for (let stop = 1; stop <= 2; stop++) {
            await button("Next stop").tap();
            await checkArt();
          }
        }
        await page.getByRole("link", { name: /Return to film/ }).tap();
        await ready();
      }
      if (i === 0 || (i + 1) % 10 === 0)
        console.log(
          engine.name(),
          "round",
          i + 1,
          "distinct illustrations",
          pictures.size,
        );
    }
    for (const hash of ["arctic", "kelp", "reef"]) {
      await page.evaluate((h) => (location.hash = h), hash);
      await expect(
        page.locator(hash === "reef" ? ".reefCopy" : ".diveText"),
      ).toBeVisible();
      if (hash === "reef") {
        await button("Hake").waitFor();
        for (const name of [
          "Coral",
          "Hake",
          "Squid",
          "Meadow",
          "Grass",
          "Salema",
          "Wrasse",
        ]) {
          await button(name).tap();
          await checkArt();
        }
      } else {
        await checkArt();
        for (let stop = 1; stop <= 2; stop++) {
          await button("Next stop").tap();
          await checkArt();
        }
      }
    }
    await page.evaluate(() => (location.hash = "first-dive"));
    await checkArt();
    await expect(page.locator(".firstSite")).toContainText("258 m");
    await button("Look closer").tap();
    await expect(page.locator(".firstDive")).toContainText("2008-11-06");
    await button("Read survey evidence").tap();
    await expect(page.locator(".proofTag")).toHaveText("Observed");
    await expect(page.locator(".scienceSheet")).toContainText(
      "Madrepora oculata",
    );
    await button("Return to scene").tap();
    await button("Open dive journal").tap();
    const notes = page.getByLabel("Dive notes");
    await notes.fill("Coral cups");
    await page.setViewportSize({ width: 390, height: 320 });
    await expect(notes).toBeInViewport({ ratio: 1 });
    await expect
      .poll(() =>
        notes.evaluate((field) => {
          const r = field.getBoundingClientRect();
          return document.elementFromPoint(r.left + 12, r.top + 12) === field;
        }),
      )
      .toBe(true);
    await page.setViewportSize({ width: 390, height: 844 });
    await button("Finish first dive").tap();
    await button("Keep exploring").tap();
    await expect(page).toHaveURL(/#reef$/);
    await button("Expedition journal").tap();
    await expect(page.getByLabel("Dive notes")).toHaveValue("Coral cups");
    expect(pictures.size).toBe(25);
    expect(await page.evaluate(() => window.attempts)).toBe(1);
    expect(errors).toEqual([]);
    console.log(
      engine.name(),
      "verified First dive, all 25 illustrations, one failed WebGL request and no 3D imports",
    );
  } finally {
    await browser.close();
  }
}
