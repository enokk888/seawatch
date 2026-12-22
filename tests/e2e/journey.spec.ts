import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

test("journey follows a verified observation through depth, evidence and research atlas", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#life");
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  await expect(page.getByText("Illustrative scene")).toBeVisible();
  await expect(page).toHaveURL(/view=journey&release=/);
  const release = new URL(page.url()).searchParams.get("release");
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("link", { name: "Dive here" }).press("Enter");
  await expect(page.locator("h1")).toBeFocused();
  const slider = page.getByLabel("Illustrative depth in metres");
  await expect(slider).toHaveValue("0");
  await slider.press("End");
  await expect(page.getByText("310 m", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "View evidence" }).press("Enter");
  await expect(page.getByText("Observation #1")).toBeVisible();
  await expect(page.getByRole("link", { name: /SEANOE/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Save to notebook" }).click();
  await expect(page.getByLabel("Investigation title")).toBeEnabled();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Open in research atlas" }).click();
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
  expect(new URL(page.url()).searchParams.get("release")).toBe(release);
});
test("phone selects a gap and keeps the selected square on the atlas", async ({
  browser,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  await page.goto("/#life");
  await page.getByRole("link", { name: "Unknown" }).tap();
  await page.getByRole("button", { name: /Square 1, 0 records/ }).tap();
  await expect(page.getByText("No survey records")).toBeVisible();
  await page.getByRole("link", { name: "Compare in atlas" }).tap();
  await page.getByRole("button", { name: /Compare cells ·/ }).tap();
  await expect(
    page.getByText("No records in this release for this cell"),
  ).toBeVisible();
  await context.close();
});
test("unavailable globe keeps the journey usable and search reaches the atlas", async ({
  page,
}) => {
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.goto("/#life");
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Globe unavailable");
  await page.getByRole("link", { name: "Fly to canyon" }).click();
  await page.getByRole("button", { name: "Search destinations" }).click();
  await page.getByRole("searchbox").fill("research atlas");
  await page.getByRole("link", { name: /Research atlas/ }).click();
  await expect(page.getByLabel("Dive ID")).toBeVisible();
});

test("underwater camera supports keyboard discovery with reduced motion and a missing guide", async ({
  page,
}) => {
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#life");
  await page.getByRole("link", { name: "Explore in 3D" }).press("Enter");
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.getByRole("alert")).toContainText("Guide unavailable");
  await expect(page.getByRole("button", { name: "Hake" })).toHaveCount(0);
  // Software WebGL initialization competes with the other browser workers.
  await expect(page.getByText("Entering the water…")).toBeHidden({
    timeout: 15000,
  });
  await expect(
    page.getByRole("button", { name: "Resume motion" }),
  ).toBeVisible();
  const canvas = page.locator(".reefCanvas");
  await canvas.press("ArrowRight");
  await canvas.press("+");
  await canvas.press("Enter");
  await expect(page.getByText("Coral cup")).toBeVisible();
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  const light = page.getByRole("button", { name: "Dive light" });
  await light.click();
  await expect(light).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Reset camera" }).click();
  await expect(page.getByText("Coral cup")).toBeHidden();
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("link", { name: "View record" }).click();
  await expect(page.getByText("Observation #1")).toBeVisible();
});

test("lost WebGL on a small touch screen keeps survey access and offers retry", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    reducedMotion: "reduce",
    hasTouch: true,
  });
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.goto("/#reef");
  await page.getByRole("button", { name: "Look closer" }).tap();
  await page.locator(".reefCanvas").dispatchEvent("webglcontextlost");
  await expect(
    page.getByText("3D unavailable.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "View record" })).toHaveAttribute(
    "href",
    "#evidence",
  );
  await page.getByRole("button", { name: "Retry 3D" }).tap();
  await page.getByRole("button", { name: "Dive light" }).tap();
  await page.getByRole("link", { name: "Life", exact: true }).tap();
  await expect(page).toHaveURL(/#life$/);
  await page.close();
});

test("free swim discovers a survey, returns from inspection and keeps a keyboard exit", async ({
  page,
}) => {
  await page.route("**/life/latest.json", (r) => r.fulfill({ status: 503 }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 800, height: 640 });
  await page.goto("/#reef");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Free swim").press("Enter");
  await expect(page.getByText(/0 \/ 1 discovered/)).toBeVisible();
  await expect(page.locator(".reefCanvas")).toBeFocused();
  for (let n = 0; n < 8; n++) await page.keyboard.press("w");
  await expect(page.getByText(/1 \/ 1 discovered/)).toBeVisible();
  await expect(page.getByText(/310 m/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator(".reefMarker")).toHaveCSS("opacity", "1");
  await button("Resume swim").click();
  await expect(button("Inspect")).toBeVisible();
  await button("Return to start").click();
  await expect(button("Find coral")).toBeVisible();
  await button("Find coral").click();
  await expect(button("Inspect")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Free swim")).toBeVisible();
});

test("deep descent offers a keyboard light, keeps the synthetic label and opens the pinned record", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#life");
  await page.getByRole("link", { name: "Deep descent" }).press("Enter");
  await expect(page.getByText("Synthetic demo data")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Practice coral" }),
  ).toBeVisible();
  const beam = page.getByRole("button", { name: "Wide beam" });
  await beam.click();
  await expect(beam).toHaveAttribute("aria-pressed", "true");
  await page.locator(".deepView").press("ArrowLeft");
  await page.locator(".deepView").press("Enter");
  const record = page.getByRole("link", { name: "View record" });
  expect(await record.getAttribute("href")).toContain(
    `release=${new URL(page.url()).searchParams.get("release")}&id=1&`,
  );
  await record.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Observation #1" }),
  ).toBeVisible();
});
test("deep survey stays readable without graphics", async ({ page }) => {
  await page.route("**/canyonDeep.ts*", (r) => r.abort());
  await page.goto("/#deep");
  await expect(page.getByRole("alert")).toContainText("3D unavailable");
  await expect(page.getByRole("link", { name: "View record" })).toHaveAttribute(
    "href",
    /id=1&/,
  );
  await page.getByRole("link", { name: "Encounters" }).click();
  await expect(page).toHaveURL(/#reef$/);
});

test("ocean sound is opt-in and follows a keyboard descent in one audio context", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = GainNode.prototype.connect;
    // Meter the actual output after the volume control, without changing its routing.
    GainNode.prototype.connect = new Proxy(original, {
      apply(target, node: GainNode, args) {
        if (args[0] === node.context.destination) {
          const meter = node.context.createAnalyser();
          Reflect.apply(target, node, [meter]);
          const samples = new Float32Array(meter.fftSize);
          const update = () => {
            meter.getFloatTimeDomainData(samples);
            const peak = samples.reduce((v, s) => Math.max(v, Math.abs(s)), 0);
            document.documentElement.dataset.peak = String(peak);
            if (node.context.state === "closed")
              document.documentElement.dataset.closed = "yes";
            else requestAnimationFrame(update);
          };
          const data = document.documentElement.dataset;
          data.sessions = String(Number(data.sessions ?? 0) + 1);
          update();
        }
        return Reflect.apply(target, node, args);
      },
    });
  });
  await page.goto("/#life");
  const speaker = page.getByRole("button", { name: "Ocean sound" });
  await speaker.press("Enter");
  await expect(page.getByText(/All calls and effects/)).toBeVisible();
  const html = page.locator("html");
  expect(await html.getAttribute("data-sessions")).toBeNull();
  const peak = async () => Number(await html.getAttribute("data-peak"));
  await page.getByRole("button", { name: "Play sound" }).press("Enter");
  await expect.poll(peak).toBeGreaterThan(0.005);
  const volume = page.getByLabel("Sound volume");
  await volume.press("Home");
  await expect.poll(peak).toBeLessThan(0.0001);
  await volume.press("End");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Dive here" }).press("Enter");
  await page.getByLabel("Illustrative depth in metres").press("End");
  await expect.poll(peak).toBeGreaterThan(0.005);
  await expect(html).toHaveAttribute("data-sessions", "1");
  await speaker.press("Enter");
  await expect(volume).toHaveValue("100");
  await page.getByRole("button", { name: "Mute sound" }).press("Enter");
  await expect(html).toHaveAttribute("data-closed", "yes");
});

test("touch visitors can still dive when audio is unavailable", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 680 },
    hasTouch: true,
  });
  await page.addInitScript(() =>
    Object.defineProperty(window, "AudioContext", { value: undefined }),
  );
  await page.goto("/#life");
  await page.getByLabel("Ocean sound").tap();
  await page.getByText("Play sound").tap();
  await expect(page.getByRole("alert")).toContainText("Sound unavailable");
  await page.getByLabel("Ocean sound").tap();
  await page.getByRole("link", { name: "Dive here" }).tap();
  await expect(page.getByLabel("Illustrative depth in metres")).toBeVisible();
  await page.close();
});

test("a framed moment survives reload, caption changes and cancelled deletion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#reef");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Dive moments").click();
  await button("Preview Glass bells").click();
  await expect(page.locator(".momentNow")).toContainText("Glass bells");
  await page.keyboard.press("p");
  const room = page.locator(".photoRoom");
  await expect(room).toBeVisible();
  await expect(room).toContainText("Synthetic demo");
  await expect(room.locator(".photoMoment")).toContainText("Moment preview");
  await button("1:1").click();
  await button("Composition grid").click();
  await page.getByLabel("Photo zoom").press("ArrowRight");
  const canvas = room.locator("canvas");
  await canvas.press("ArrowRight");
  const size = await canvas.evaluate((el: HTMLCanvasElement) => {
    const context = el.getContext("2d");
    if (!context) throw Error("Photo canvas unavailable");
    const data = context.getImageData(0, el.height >> 1, el.width, 1).data;
    const blues = new Set<number>();
    for (let i = 2; i < data.length; i += 4) blues.add(data[i]);
    return [el.width, el.height, blues.size];
  });
  expect(size[0]).toBe(size[1]);
  expect(size[2]).toBeGreaterThan(5);
  await button("Favourite photo").click();
  const caption = page.getByLabel("Photo caption");
  await caption.fill("Floating bells");
  await button("Save to album").click();
  await expect(room).toBeHidden();
  await page.reload();
  await button("Expedition album").click();
  await button("Moments").click();
  const tile = room.locator(".photoShelf button");
  await tile.click();
  await expect(room.locator(".photoStage img")).toHaveJSProperty(
    "naturalWidth",
    size[0],
  );
  await expect(caption).toHaveValue("Floating bells");
  await expect(room.locator(".savedScience>summary")).toHaveText("Fiction");
  await expect(button("Favourite photo")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await caption.fill("Glass in the dark");
  await button("Save changes").click();
  await button("Favourites").click();
  await expect(tile).toContainText("Glass in the dark");
  await tile.click();
  await button("Delete photo").click();
  await button("Cancel").click();
  await button("Delete photo").click();
  await button("Delete").click();
  await expect(room).toContainText("Your first dive photo");
});

test("a blocked photo store still lets the diver download the shot", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", { value: undefined }),
  );
  await page.goto("/#reef");
  await page.getByRole("button", { name: "Dive moments" }).waitFor();
  await page.getByRole("button", { name: "Take photo" }).click();
  await page.getByRole("button", { name: "Save to album" }).click();
  await expect(page.locator(".photoRoom [role=alert]")).toContainText(
    "Download",
  );
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download JPEG" }).click();
  expect((await download).suggestedFilename()).toMatch(/\.jpg$/);
});

test("the expedition journal links only this dive’s album photos, exports notes and preserves separate visits", async ({
  page,
}) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#reef");
  await button("Look closer").click();
  await button("Dive moments").click();
  await button("Preview Glass bells").click();
  await expect(page.locator(".momentNow")).toContainText("Glass bells");
  await page.keyboard.press("p");
  await page.getByLabel("Photo caption").fill("Lanterns");
  await button("Save to album").click();
  await expect
    .poll(() =>
      page
        .locator(".photoRoom")
        .evaluate((el) =>
          el.hasAttribute("open")
            ? el.getAttribute("data-operation")
            : "closed",
        ),
    )
    .toBe("closed");
  await expect(page.locator(".photoRoom")).toBeHidden();
  await button("Expedition journal").press("Enter");
  const journal = page.locator(".logBook");
  await expect(journal).toContainText("Synthetic demo");
  await expect(journal.locator(".logTrail")).toContainText("Discovery");
  await expect(journal.locator(".logTrail")).toContainText("Preview");
  await expect(journal.locator(".logTrail")).not.toContainText("Spontaneous");
  await expect(journal.locator("figure")).toContainText("Lanterns");
  await expect(journal.locator("figure .savedScience>summary")).toHaveText(
    "Fiction",
  );
  await expect(
    journal.locator(".logTrail .savedScience[data-origin=Practice]"),
  ).toHaveCount(1);
  await button("Rename chapter").click();
  await page.getByLabel("Chapter title").fill("First swim");
  await page
    .getByLabel("Dive notes")
    .fill("Looking up <em>through</em> the water");
  await page.keyboard.press("Escape");
  await page.goto("/#deep");
  await expect(page.locator(".deepStory h1")).toHaveText("Practice coral", {
    timeout: 15000,
  });
  await expect(page.locator(".deepStory output")).toHaveText(/\d+ m/);
  await button("Expedition journal").click();
  await expect(journal.locator("figure")).toHaveCount(0);
  await expect(journal.locator(".logRoute")).toContainText("Deepest stop");
  await button("Older chapter").click();
  await expect(journal.locator("h2")).toHaveText("First swim");
  const download = page.waitForEvent("download");
  await button("Download chapter").click();
  const stream = await (await download).createReadStream();
  let html = "";
  for await (const part of stream) html += part;
  expect(html).toContain("data:image/jpeg;base64,");
  expect(html).toContain("An original SeaWatch story.");
  expect(html).toContain("Synthetic survey");
  expect(html).not.toContain("proofRecord");
  expect(html).toContain("&lt;em&gt;through&lt;/em&gt;");
  expect(html).not.toContain("blob:");
  await button("Delete chapter").click();
  await button("Delete").click();
  await expect(button("Older chapter")).toBeDisabled();
  await page.keyboard.press("Escape");
  await button("Expedition album").click();
  await expect(page.locator(".photoShelf")).toContainText("Lanterns");
});

test("the encyclopedia remembers practice finds and photos without inventing world records", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/#reef");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Look closer").press("Enter");
  await page.keyboard.press("p");
  await page.getByLabel("Photo caption").fill("My branch");
  await button("Save to album").click();
  await expect(page.locator(".photoRoom")).toBeHidden();
  await page.reload();
  await button("Expedition journal").click();
  await button("Ocean encyclopedia").click();
  const guide = page.locator(".eco");
  await expect(guide).toContainText("1 of 7 discovered");
  await button("My discoveries").click();
  await expect(guide.locator(".ecoShelf > button")).toHaveCount(1);
  await guide.getByRole("button", { name: /Cold-water coral/ }).click();
  await expect(guide).toContainText("Synthetic demo");
  await expect(guide.locator("canvas")).toHaveCount(0);
  await expect(guide.locator("figcaption")).toContainText("My branch");
  await button("Highlight coral cups").press("Enter");
  await expect(button("Hide highlight")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator(".logBook")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Menu").click();
  await page.locator(".ecoEntry").click();
  await expect(guide.locator(".ecoShelf > button")).toHaveCount(7);
});

test("ecosystem waypoints keep a separate illustrated dive and recover from graphics loss", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#world");
  await page.getByRole("link", { name: "Ocean ecosystems" }).press("Enter");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByRole("button", { name: /Under the ice/ }).press("Enter");
  await page.getByRole("link", { name: "Dive in · Baffin Bay" }).press("Enter");
  await expect(page.locator(".diveText h1")).toHaveText("Under the ice");
  await expect(button("Resume motion")).toBeVisible({ timeout: 15000 });
  const canvas = page.locator(".habitatWater");
  await canvas.press("ArrowRight");
  await canvas.press("+");
  await button("Next stop").press("Enter");
  await expect(page.locator(".diveText h2")).toHaveText("Frozen cathedral");
  await button("Dive light").press("Enter");
  await expect(button("Dive light")).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("Frozen cathedral");
  await expect(page.locator(".photoNotes")).toContainText("Baffin Bay");
  await page.keyboard.press("Escape");
  await button("Expedition journal").click();
  await expect(page.locator(".logTrail .logItem")).toHaveCount(2);
  await expect(page.locator(".logRoute")).toContainText("Baffin Bay");
  await expect(page.locator(".logBook")).toContainText("Synthetic demo");
  await page.keyboard.press("Escape");
  await canvas.dispatchEvent("webglcontextlost");
  await expect(page.getByRole("alert")).toContainText("3D unavailable");
  await button("Retry dive").click();
  await expect(button("Next stop")).toBeVisible({ timeout: 15000 });
  await page.getByRole("link", { name: "Ecosystems", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Dive in · Baffin Bay" }),
  ).toBeVisible();
});

test("swim by hand to a cave, photograph it and record a single discovery", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 840, height: 640 });
  await page.goto("/#lagoon");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Free swim").press("Enter");
  await expect(page.locator(".habitatWater")).toBeFocused();
  await button("Follow manta").click();
  await expect(button("Take control")).toBeVisible({ timeout: 15000 });
  await page.keyboard.press("ArrowRight");
  await expect(button("Take control")).toHaveCount(0, { timeout: 15000 });
  await button("Pause motion").click();
  await page.keyboard.press("Home");
  // Send equal strokes between frames so software WebGL speed cannot change the distance.
  await page.evaluate(() => {
    for (let i = 0; i < 50; i++) {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "w" }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "w" }));
    }
  });
  await expect(page.locator(".openWater strong")).toHaveText("Pearl grotto");
  await button("Dive light").click();
  await expect(
    page.getByText("Try another stop for a different cave"),
  ).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("Pearl grotto");
  await page.keyboard.press("Escape");
  await button("Expedition journal").click();
  await expect(
    page.locator(".logTrail .logItem").filter({ hasText: "Pearl grotto" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(button("Free swim")).toBeVisible();
});

for (const [id, guide] of [
  ["lagoon", "manta"],
  ["kelp", "sea lion"],
  ["arctic", "beluga"],
  ["vents", "jelly"],
  ["abyss", "jelly"],
]) {
  test(`touch swimming and safe exit at ${id}`, async ({ browser }) => {
    test.slow();
    const page = await browser.newPage({
      viewport: { width: 320, height: 640 },
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto(`/#${id}`);
    await button("Next stop").tap();
    await button("Free swim").tap();
    await button(`Follow ${guide}`).tap();
    await expect(button("Take control")).toBeVisible({ timeout: 15000 });
    await button("Rise").tap();
    await expect(button("Take control")).toHaveCount(0, { timeout: 15000 });
    await button("Dive").tap();
    await button("Return to start").tap();
    await button("Guided dive").tap();
    await expect(
      page.locator(".stations button[aria-pressed=true]"),
    ).toHaveText("02");
    await page.close();
  });
}

test("the middle cave opens onto a continuous canyon and a labelled wreck", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#kelp");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Next stop").click();
  await button("Free swim").click();
  const canvas = await page.locator(".habitatWater").elementHandle();
  const swim = async (count: number, target: string) => {
    await page.evaluate((n) => {
      for (let i = 0; i < n; i++) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "w" }));
        window.dispatchEvent(new KeyboardEvent("keyup", { key: "w" }));
      }
    }, count);
    await expect(page.locator(".openWater strong")).toHaveText(target, {
      timeout: 15000,
    });
  };
  await swim(50, "Jade passage");
  await expect(button("Ride current")).toBeVisible();
  await swim(42, "Ribbon forest");
  await swim(42, "Lantern canyon");
  await swim(36, "The Marigold");
  expect(await canvas?.evaluate((el) => el.isConnected)).toBe(true);
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("The Marigold");
  await expect(page.locator(".photoNotes")).toContainText(
    "Illustrated passage",
  );
  await page.keyboard.press("Escape");
  await button("Expedition journal").click();
  await expect(
    page.locator(".logTrail .logItem").filter({ hasText: "The Marigold" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await expect(page.locator(".openWater strong")).toHaveText("Free swim");

  await page.reload();
  await button("Free swim").press("Enter");
  await expect(button("The Petrel")).toHaveCount(0);
  await button("The Marigold").press("Enter");
  await expect(page.locator(".openWater .swimInfo small")).toContainText(
    "Night · Visit 2",
  );
  await expect(page.getByText("A curious octopus approaches")).toBeVisible({
    timeout: 15000,
  });
  await button("Dive light").click();
  await expect(page.getByText("A curious octopus approaches")).toHaveCount(0);
  await button("Dive light").click();
  await expect(page.getByText("A curious octopus approaches")).toBeVisible();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes")).toContainText(
    "Night · Dive light off",
  );
  await page.keyboard.press("Escape");
  await button("Expedition journal").click();
  await expect(
    page.locator(".logTrail .logItem").filter({ hasText: "a curious octopus" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await button("Day dive").click();
  await expect(page.locator(".openWater .swimInfo small")).toContainText(
    "Day · Visit 2",
  );
});

test("an offshore crossing starts quietly, joins the pod and returns to a paused dive", async ({
  browser,
}) => {
  test.slow();
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/#arctic");
  await button("Free swim").tap();
  await button("Migrations").tap();
  await expect(button("Ocean sound")).toHaveAttribute("data-active", "false");
  await button("Sound").tap();
  await expect(button("Play sound")).toBeVisible();
  await page.keyboard.press("Escape");
  await button("Begin crossing").press("Enter");
  await expect(page.locator(".migrationInfo strong")).toHaveText(
    "Distant call",
  );
  await button("Join dolphins").tap();
  await expect(page.locator(".migrationInfo strong")).toHaveText("Dolphin pod");
  await button("Pause motion").tap();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("Dolphin pod");
  await expect(page.locator(".photoNotes")).toContainText(
    "Illustrated migration",
  );
  await page.keyboard.press("Escape");
  await button("Expedition journal").tap();
  await expect(
    page.locator(".logTrail .logItem").filter({ hasText: "a pod of dolphins" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(button("Follow beluga")).toBeVisible();
  await expect(button("Resume motion")).toBeVisible();
  await page.close();
});

test("midnight photographs preserve the mystery and return to the original lamp and pause", async ({
  browser,
}) => {
  test.slow();
  const page = await browser.newPage({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/#lagoon");
  await button("Free swim").tap();
  const lamp = await button("Dive light").getAttribute("aria-pressed");
  await button("Midnight zone").tap();
  await expect(button("Ocean sound")).toHaveAttribute("data-active", "false");
  await button("Begin descent").press("Enter");
  for (const name of [
    "Anglerfish",
    "Comb jelly",
    "Vampire squid",
    "Giant siphonophore",
    "Something stirs",
  ]) {
    await button("Next encounter").tap();
    await expect(page.locator(".migrationInfo strong")).toHaveText(name);
    if (name === "Comb jelly") {
      await button("Pause motion").tap();
      await button("Science behind this scene").tap();
      const science = page.locator(".scienceSheet[open]");
      await expect(science.locator(".proofTag")).toHaveText("Illustrated");
      await expect(science).toContainText("diffraction");
      await expect(
        science.getByRole("link", { name: /MBARI/ }),
      ).toHaveAttribute("href", /biooptics/);
      await button("Back to my view").tap();
      await button("Resume motion").tap();
    }
  }
  await button("Pause motion").tap();
  await button("Dive light").tap();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText(
    "Unidentified silhouette",
  );
  await expect(page.locator(".photoNotes")).toContainText(
    "Illustrated midnight zone",
  );
  await page.keyboard.press("Escape");
  await button("Next encounter").tap();
  await expect(button("Replay")).toBeVisible();
  await button("Previous").tap();
  await button("Expedition journal").tap();
  await expect(
    page
      .locator(".logTrail .logItem")
      .filter({ hasText: "an unidentified silhouette" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(button("Resume motion")).toBeVisible();
  await expect(button("Dive light")).toHaveAttribute(
    "aria-pressed",
    String(lamp),
  );
  await expect(button("Follow manta")).toBeVisible();
  await page.close();
});

test("the abyssal trail leads through bones to a lamp-sensitive survey lander", async ({
  browser,
}) => {
  test.slow();
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/#lagoon");
  await button("Free swim").tap();
  await button("Abyssal frontier").tap();
  await expect(button("Resume motion")).toBeVisible();
  await button("Ride to bones").press("Enter");
  await button("Side view").tap({ timeout: 30000 });
  await button("Trace the cable").tap();
  await button("Switch off lamp").tap({ timeout: 40000 });
  await expect(page.locator(".migrationInfo strong")).toHaveText(
    "Whale transmission",
  );
  await button("Pause motion").tap();
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("Whale transmission");
  await expect(page.locator(".photoNotes")).toContainText(
    "Illustrated abyssal frontier",
  );
  await page.keyboard.press("Escape");
  await button("Dive light").tap();
  await expect(button("Switch off lamp")).toBeVisible();
  await button("Switch off lamp").tap();
  await button("Expedition journal").tap();
  await expect(
    page
      .locator(".logTrail .logItem")
      .filter({ hasText: "a whale transmission" }),
  ).toHaveCount(1);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await expect(button("Ride to bones")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Resume motion")).toBeVisible();
  await expect(button("Dive light")).toHaveAttribute("aria-pressed", "true");
  await page.close();
});

test("lost expedition tapes play on request, persist and bring the pod home", async ({
  browser,
}) => {
  test.setTimeout(180000);
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const enter = async () => {
    await button("Free swim").tap();
    await button("Lost expeditions").tap();
  };
  await page.goto("/#lagoon");
  await enter();
  await button("Enter submarine").press("Enter");
  await button("Recover tape").tap({ timeout: 45000 });
  await expect(button("Play recording")).toBeVisible();
  await expect(
    page.locator(".receiver .savedScience>summary").first(),
  ).toHaveText("Fiction");
  await button("Play recording").tap();
  await button("Stop recording").tap();
  await expect(button("Send reply")).toHaveCount(0);
  await page.reload();
  await enter();
  await expect(page.locator(".migrationInfo")).toContainText(
    "1 / 3 recordings",
  );
  await button("Find station").tap();
  await button("Recover tape").tap({ timeout: 60000 });
  await expect(page.getByText("An empty berth")).toBeVisible();
  await button("Next signal").tap();
  await button("Recover tape").tap({ timeout: 45000 });
  await button("Send reply").tap();
  await expect(page.locator(".migrationInfo strong")).toHaveText(
    "The returning pod",
  );
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("The returning pod");
  await page.keyboard.press("Escape");
  await button("Signals").tap();
  await page.keyboard.press("Escape");
  await expect(button("Back to swim")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button("Resume motion")).toBeVisible();
  await page.close();
});

test("watch mode centres illustrated field notes and preserves paused stop and photography", async ({
  browser,
}) => {
  test.slow();
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && /shader|webgl/i.test(msg.text()))
      errors.push(msg.text());
  });
  await page.goto("/#lagoon");
  await button("Watch habitat").tap();
  await expect(button("Resume motion")).toBeVisible();
  await expect(page.locator(".filmCaption")).toContainText("Manta crossing");
  await button("Field captions").tap();
  await expect(page.locator(".filmCaption p")).toHaveCount(0);
  await button("Next stop").tap();
  await button("Field captions").tap();
  await expect(page.locator(".filmCaption")).toContainText("Table garden");
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes h2")).toHaveText("Table garden");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator(".stations button[aria-pressed=true]")).toHaveText(
    "02",
  );
  await page.locator(".habitatWater").press("f");
  await button("Exit watch mode").tap();
  await expect(button("Free swim")).toBeVisible();
  expect(errors).toEqual([]);
  await page.close();
});

test("science stays with a lagoon frame on a phone and reopens offline", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 680 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/#lagoon");
  await expect(button("Free swim")).toBeVisible();
  await button("Science behind this scene").tap();
  const sheet = page.locator(".scienceSheet[open]");
  await expect(sheet.locator(".proofTag")).toHaveText("Illustrated");
  await expect(sheet).toContainText("belly spots");
  expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await button("Back to my view").tap();
  await expect(button("Free swim")).toBeVisible();
  await page.keyboard.press("i");
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.keyboard.press("p");
  await expect(page.locator(".photoNotes .savedScience>summary")).toHaveText(
    "Illustrated",
  );
  await button("Save to album").tap();
  await expect(page.locator(".photoRoom")).toBeHidden();
  await page.reload();
  await button("Expedition album").tap();
  await page.context().setOffline(true);
  await page.locator(".photoShelf button").first().tap();
  await page.locator(".photoNotes .savedScience>summary").tap();
  await expect(page.locator(".photoNotes .savedScience")).toContainText(
    "belly spots",
  );
  await page.close();
});

test("album returns to the exact dive, with its photos and evidence, without losing edits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 680 });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/#reef");
  await button("Look closer").click();
  for (const name of ["Morning", "Sunset"]) {
    await button("Take photo").click();
    await page.getByLabel("Photo caption").fill(name);
    await button("Save to album").click();
    await expect(page.locator(".photoRoom")).toBeHidden();
  }
  await button("Expedition journal").click();
  await page.getByLabel("Dive notes").fill("First reef dive");
  await page.keyboard.press("Escape");
  await page.goto("/#deep");
  await expect(page.locator(".deepStory h1")).toHaveText("Practice coral", {
    timeout: 15000,
  });
  await button("Expedition album").click();
  await page
    .locator(".photoShelf button")
    .filter({ hasText: "Morning" })
    .click();
  await page.getByLabel("Photo caption").fill("Unfinished edit");
  await button("Open dive chapter").press("Enter");
  await expect(page.getByLabel("Dive notes")).toHaveValue("First reef dive");
  const thumb = page.getByRole("button", { name: /Open photo .*Morning/ });
  await thumb.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Chapter photos" });
  await expect(viewer.locator("h2")).toHaveText("Morning");
  await expect(viewer).toContainText("Synthetic demo");
  await viewer.locator(".savedScience > summary").click();
  await expect(viewer.locator(".savedScience p").first()).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.locator("h2")).toHaveText("Sunset");
  await button("Previous chapter photo").click();
  await expect(viewer.locator("h2")).toHaveText("Morning");
  expect(await viewer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
    0,
  );
  await page.keyboard.press("Escape");
  await expect(thumb).toBeFocused();
  await button("Back to photo").click();
  await expect(button("Open dive chapter")).toBeFocused();
  await expect(page.getByLabel("Photo caption")).toHaveValue("Unfinished edit");
  await button("Open dive chapter").click();
  await button("Delete chapter").click();
  await button("Delete").click();
  await page.keyboard.press("Escape");
  await button("Open dive chapter").click();
  await expect(page.getByRole("alert")).toContainText("chapter is unavailable");
  await expect(page.locator(".logBook")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#deep$/);
});

test("a delayed photo encoder keeps the crop and writes one captioned photo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#reef");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("Look closer")).toBeEnabled({ timeout: 15000 });
  await button("Take photo").click();
  await button("1:1").click();
  await page.getByLabel("Photo caption").fill("Coral tips");
  await page.evaluate(() => {
    // Hold the real database open result until the original encoder returns.
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, version) {
      IDBFactory.prototype.open = open;
      const request = open.call(this, name, version);
      request.addEventListener(
        "success",
        (event) => {
          event.stopImmediatePropagation();
          window.addEventListener(
            "release-storage",
            () => request.dispatchEvent(new Event("success")),
            { once: true },
          );
          document.body.dataset.waiting = "storage";
        },
        { once: true },
      );
      return request;
    };
    const native = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) {
      HTMLCanvasElement.prototype.toBlob = native;
      window.addEventListener(
        "release-encoder",
        () => native.call(this, callback, type, quality),
        { once: true },
      );
    };
  });
  await button("Save to album").click();
  await expect(button("Preparing photo…")).toBeDisabled();
  await expect(page.getByLabel("Photo caption")).toBeDisabled();
  await expect(page.locator("body")).toHaveAttribute("data-waiting", "storage");
  await expect(button("Saving…")).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event("release-encoder")));
  await page.keyboard.press("Escape");
  await expect(button("Saving…")).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event("release-storage")));
  await expect(page.locator(".photoRoom")).toBeHidden();
  await button("Expedition album").click();
  const tile = page.locator(".photoShelf button");
  await expect(tile).toHaveCount(1);
  await tile.click();
  await expect(page.getByLabel("Photo caption")).toHaveValue("Coral tips");
  const image = page.locator(".photoStage img");
  await expect
    .poll(() =>
      image.evaluate(
        (el: HTMLImageElement) =>
          el.naturalWidth > 0 && el.naturalWidth === el.naturalHeight,
      ),
    )
    .toBe(true);
});
