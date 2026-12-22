// Exercise the packaged files in isolation. Change only the disposable pointer.
import { chromium, expect } from "@playwright/test";
import {
  mkdtemp,
  readFile,
  writeFile,
  rename,
  rm,
  readdir,
} from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { preview } from "vite";

const dir = await mkdtemp(join(tmpdir(), "seawatch-"));
let browser, server;
try {
  execFileSync("python3", [
    "-m",
    "zipfile",
    "-e",
    "output/seawatch-preview.zip",
    dir,
  ]);
  server = await preview({
    configFile: false,
    build: { outDir: dir },
    preview: { host: "127.0.0.1", port: 4192, strictPort: true },
  });
  browser = await chromium.launch();
  const context = await browser.newContext({ hasTouch: true });
  const page = await context.newPage();
  const base = "http://127.0.0.1:4192/";
  const shaderErrors = [];
  page.on("console", (message) => {
    if (/shader error|VALIDATE_STATUS.*false/i.test(message.text()))
      shaderErrors.push(message.text());
  });
  const external = [];
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    external.push(url);
    return route.abort();
  });
  const pointer = join(dir, "latest.json");
  const current = JSON.parse(await readFile(pointer, "utf8"));
  const revisions = (await readdir(dir))
    .filter((n) => n.endsWith(".bin"))
    .map((n) => n.slice(0, -4));
  const switchTo = async (revision) => {
    await writeFile(pointer + ".tmp", JSON.stringify({ ...current, revision }));
    await rename(pointer + ".tmp", pointer);
    await page.goto(base + "?view=atlas");
    await expect(page.locator(".stats strong").first()).toHaveText("38,921");
    await expect(page).toHaveURL(new RegExp("release=" + revision));
    console.log("Verified", revision);
  };
  await switchTo(current.revision);
  const pinned = page.url();
  await page.goto(base + "#ocean");
  const cut=page.locator(".oceanCut");
  await expect(cut).toContainText("The living");
  await expect(cut.locator(".filmImage")).toHaveCSS("opacity","1",{timeout:15000});
  for(const name of ["Reef","Descent","Coral","Vents","Abyss"]){
    await cut.getByRole("button",{name:new RegExp("Chapter 0. "+name)}).tap();
    await expect(cut).not.toContainText("Loading scene",{timeout:15000});
    await expect(cut.locator(".filmImage")).toHaveCSS("opacity","1");
    await expect(cut.getByRole("alert")).toHaveCount(0);
    if(name==="Coral")await expect(cut).toContainText("258 m");
  }
  await expect(cut.getByText("Explore here")).toHaveAttribute("href","#abyss");
  console.log("Verified documentary Earth, reef, descent, coral, vents and abyss");
  await page.goto(base + "#life");
  await expect(page.getByText("Madrepora oculata")).toBeVisible();
  await expect(page.locator(".jpin")).toContainText("258 m");
  await expect
    .poll(() => page.locator(".backdrop").evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  const speaker = page.getByRole("button", { name: "Ocean sound" });
  await speaker.click();
  await page.getByRole("button", { name: "Play sound" }).click();
  await expect(page.getByRole("button", { name: "Mute sound" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await page.getByRole("button", { name: "Gulf of Lion", exact: true }).click();
  await page.getByRole("button", { name: "Gulf", exact: true }).click();
  await expect(page.getByLabel("Flight progress")).toHaveValue("620");
  await page.getByRole("button", { name: "Canyon", exact: true }).click();
  await expect(page.getByText("Coral · 258 m")).toBeVisible();
  await page.getByRole("link", { name: "Skip flight" }).click();
  await page.getByRole("link", { name: "Dive here" }).click();
  await page.getByLabel("Illustrative depth in metres").press("End");
  await expect(page.locator("output")).toHaveText("258 m");
  await expect
    .poll(() => page.locator(".backdrop").evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: /Floor · 326 m/ }).click();
  await page.getByLabel("Illustrative depth in metres").press("End");
  await expect(page.locator("output")).toHaveText("326 m");
  await speaker.click();
  await page.getByRole("button", { name: "Mute sound" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/GEBCO places the seabed/)).toContainText(
    "survey recorded 258 m",
  );
  await page.getByRole("link", { name: "View evidence" }).click();
  await expect(page.locator(".sheet")).toContainText("ACH_P02");
  await page.getByRole("button", { name: "Zoom in on survey" }).click();
  await page.getByRole("button", { name: "Next observation" }).click();
  await expect(page.locator(".sheet")).toContainText("304 m");
  await page.getByRole("checkbox", { name: /Recorded depths only/ }).uncheck();
  await page.getByLabel("Observation in dive").press("End");
  await expect(page.locator(".sheet")).toContainText("Unrecorded");
  await page.getByRole("link", { name: "Unknown", exact: true }).click();
  await expect(page.locator(".gapRead")).toContainText("945 survey records");
  await page.goBack();
  await expect(page.locator(".sheet")).toContainText("Unrecorded");
  console.log(
    "Verified journey, globe, descent, depth gaps, evidence and coverage",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  const gridPath = "**/life/d5657295dd58f9aae0282a5093026d39a5911234cebc21ed0b88830e2d379d23.bin";
  await page.route(gridPath, route => route.fulfill({ body: "changed" }));
  await page.goto(base + "#coverage");
  const coverage = page.getByRole("region", { name: "Ocean evidence" });
  await expect(coverage).toContainText("Species grid unavailable.");
  await expect(coverage).toContainText("Multibeam · TID 11");
  await expect(coverage.locator(".covCount")).toHaveCount(0);
  await page.unroute(gridPath);
  await coverage.getByText("Retry evidence").tap();
  await expect(coverage.locator(".covCount")).toContainText("28 records");
  await coverage.getByText("Find a gap").tap();
  await expect(coverage.locator(".covCount")).toContainText("No records");
  await expect(coverage.locator(".covBed")).toContainText("Multibeam");
  await coverage.locator(".covBack").tap();
  await expect(coverage.locator(".covCount")).toContainText("28 records");
  await coverage.getByLabel("Species on the globe").selectOption("109921");
  await expect(coverage).toContainText("1,184 cells");
  await coverage.getByLabel(/Life records/).uncheck();
  await expect(coverage).toContainText("This snapshot has");
  await coverage.getByRole("link",{name:/Canyon gaps/}).tap();
  await expect(page.locator(".gapRead")).toBeVisible();
  console.log("Verified globe evidence, distinct survey scales, cell return and rejected grid recovery");
  const bajaPath = "**/voyages/1d30935c9395346e88ddad0501cd1906eeba8e834d92cbd4d8e6f8b24c97e147.json";
  await page.route(bajaPath, route => route.fulfill({ status: 410 }));
  await page.goto(base + "#cinema");
  const cinema = page.locator(".cinemaCard");
  await expect(cinema.getByRole("alert")).toBeVisible();
  await expect(cinema.getByLabel("Watch The mound")).toBeVisible();
  await expect(cinema.locator(".cinDiff")).toHaveCount(0);
  await page.unroute(bajaPath);
  await cinema.getByText("Retry Vega Baja").tap();
  await expect(cinema).toContainText("2590.5 m deeper");
  await cinema.getByText("Golden branches").tap();
  await cinema.getByText("Under the ledge").tap();
  await expect(cinema).toContainText("2366.3 m deeper");
  await cinema.getByLabel("Watch Under the ledge").press("Enter");
  const scarpFilm = page.getByRole("dialog",{name:"Expedition archive"});
  await expect(scarpFilm).toContainText("Vega Baja landslide scarp");
  await expect(scarpFilm).toContainText("02:03:20 omitted");
  await expect(scarpFilm).toContainText("3093.9 m");
  await expect(scarpFilm.locator("video")).toHaveJSProperty("duration",30);
  await scarpFilm.getByText("Slender arms").tap();
  await expect(scarpFilm.locator(".rovPanel")).toContainText("16:47:34 UTC");
  await scarpFilm.getByLabel("Return to film").tap();
  await scarpFilm.getByText("Play all · 01:30").tap();
  const bajaVideo=scarpFilm.locator("video");
  for (const title of ["Under the ledge","A star on stone"]){
    await expect(bajaVideo).toHaveJSProperty("paused",false);
    await bajaVideo.evaluate(v=>{v.currentTime=v.duration-0.2});
    await expect(scarpFilm.locator("h3")).toHaveText(title);
  }
  await expect(bajaVideo).toHaveJSProperty("paused",false);
  await scarpFilm.getByText("Wider wall").tap();
  await expect(scarpFilm.locator(".rovPanel")).toContainText("18:01:09 UTC");
  await scarpFilm.getByText("Save this moment").tap();
  await expect(scarpFilm.getByText("Saved in journal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cinema).toContainText("2366.3 m deeper");
  await page.getByRole("button",{name:"Expedition journal"}).tap();
  const savedStar=page.locator(".logItem").filter({hasText:"A star on stone"}).first();
  await savedStar.locator("summary").first().tap();
  const starLink=await savedStar.getByRole("link",{name:/Open pinned data/}).getAttribute("href");
  expect(starLink).toContain("cut=2&second=29#cinema");
  await page.goto(base+starLink);
  await expect(scarpFilm.locator("h3")).toHaveText("A star on stone");
  await expect(scarpFilm).toContainText("18:01:09 UTC");
  await scarpFilm.getByLabel("Close expedition archive").tap();
  await cinema.getByText("Explore Vega Baja profile").tap();
  await expect(page.locator(".voyCard h1")).toHaveText("Vega Baja");
  console.log("Verified Atlantic cinema, Vega Baja withdrawal, playback, stills, selected depth and journal return");
  await page.goto(base + "?view=journey&pair=pacific#cinema");
  await expect(cinema).toContainText("34.0 m deeper at Vega Baja");
  await expect(cinema).toContainText("02 May 2016");
  await cinema.getByText("Slender spires", {exact:true}).tap();
  await cinema.getByText("Under the ledge", {exact:true}).tap();
  await expect(cinema).toContainText("199.7 m deeper at Mariana vents");
  const pairSelector = cinema.getByLabel("Compare expeditions");
  await pairSelector.selectOption("2");
  await expect(cinema).toContainText("2565.7 m deeper at Mariana vents");
  await expect(cinema.getByText("Vega Baja", {exact:true})).toHaveCount(0);
  await pairSelector.selectOption("1");
  await expect(cinema).toContainText("199.7 m deeper at Mariana vents");
  await cinema.getByLabel("Watch Slender spires").press("Enter");
  const pacificFilm = page.getByRole("dialog", { name: "Expedition archive" });
  await expect(pacificFilm.locator("video")).toHaveJSProperty("duration", 30);
  await expect(pacificFilm).toContainText("01:08:25 UTC");
  await page.keyboard.press("Escape");
  await expect(cinema).toContainText("199.7 m deeper at Mariana vents");
  await cinema.getByText("What lived along the chimney?").tap();
  await cinema.getByText("Find two later samples on the profile").tap();
  const divePanel = page.locator(".voyCard");
  await divePanel.getByText("Hydrothermal sulfide",{exact:true}).tap();
  await expect(divePanel).toContainText("03:20:43 UTC");
  await expect(divePanel.locator("strong")).toHaveText("3288.7 m");
  await expect(divePanel.locator(".voySample")).toContainText("3286.9 m");
  await divePanel.getByRole("button",{name:"Isididae sp.",exact:true}).press("Enter");
  await expect(divePanel).toContainText("04:14:01 UTC");
  await expect(divePanel.locator("strong")).toHaveText("3294.6 m");
  await expect(divePanel.locator(".voySample")).toContainText("3292.6 m");
  await divePanel.getByRole("slider").press("ArrowLeft");
  await expect(divePanel.locator(".voySample")).toHaveCount(0);
  console.log("Verified Pacific comparisons, film return and independent sample depths");
  await page.goto(base + "#voyages");
  const atlasPanel = page.locator(".voyCard");
  await expect(atlasPanel.locator("img")).toHaveCount(3);
  await atlasPanel.getByText("Black plume", { exact: true }).tap();
  await expect(atlasPanel).toContainText("3284.4 m");
  await atlasPanel.getByRole("slider").press("ArrowRight");
  await atlasPanel.getByText("Watch Black plume").tap();
  const windowFilm = page.getByRole("dialog", { name: "Expedition archive" });
  await expect(windowFilm.locator("video")).toHaveJSProperty("duration", 30);
  await expect(windowFilm).toContainText("01:45:50 UTC");
  await windowFilm.getByLabel("Close expedition archive").tap();
  await expect(atlasPanel).toContainText("01:45:50 UTC");
  const vessel = atlasPanel.getByLabel("Ship and destination");
  await vessel.selectOption("1");
  await expect(atlasPanel).toContainText("12:23:45.738 UTC");
  await atlasPanel.getByText("On bottom").tap();
  await expect(atlasPanel).toContainText("13:29:37.738 UTC");
  await expect(atlasPanel.locator("img")).toHaveCount(3);
  await atlasPanel.getByText("The mound",{exact:true}).tap();
  await expect(atlasPanel).toContainText("15:17:06.738 UTC");
  await atlasPanel.getByText("Golden branches",{exact:true}).tap();
  await expect(atlasPanel).toContainText("15:31:45.738 UTC");
  await atlasPanel.getByText("A forest of spines", { exact: true }).tap();
  await expect(atlasPanel).toContainText("15:38:56.738 UTC");
  await atlasPanel.getByRole("slider").press("ArrowRight");
  await atlasPanel.getByText("Watch A forest of spines").tap();
  await expect(windowFilm).toContainText("15:38:57 UTC");
  await expect(windowFilm.locator("video")).toHaveJSProperty("duration", 30);
  await windowFilm.getByLabel("Close expedition archive").tap();
  await vessel.selectOption("2");
  await expect(atlasPanel).toContainText("12:20:21.292 UTC");
  await atlasPanel.getByText("On bottom").tap();
  await expect(atlasPanel).toContainText("14:16:50.292 UTC");
  await atlasPanel.getByRole("slider").press("End");
  await expect(atlasPanel).toContainText("20:40:03.292 UTC");
  await expect(atlasPanel).toContainText("23.6 m");
  await vessel.selectOption("3");
  await expect(atlasPanel).toContainText("562 survey records");
  await expect(atlasPanel.getByLabel("Survey dive").locator("option")).toHaveCount(8);
  await atlasPanel.getByText("Explore survey log").tap();
  await expect(page.locator("button[aria-pressed=true]").filter({hasText:"PL190-05"})).toBeVisible();
  console.log("Verified NOAA profiles, synchronized film and CALADU survey handoff");
  await page.goto(base + "#ecosystems");
  for (const [region, stop] of [
    ["Maldives", "Channel of gold"],
    ["Monterey Bay", "Holdfast reef"],
    ["Baffin Bay", "Breathing room"],
    ["East Pacific Rise", "Mineral towers"],
    ["North Pacific", "Midnight bloom"],
  ]) {
    await page.locator(".passList button").filter({ hasText: region }).tap();
    await page.getByRole("link", { name: "Dive in · " + region }).tap();
    if (["Monterey Bay", "Baffin Bay", "North Pacific"].includes(region)) {
      const study = page.locator(".regionStudy");
      await page.locator(".diveText button.reefLaunch").tap();
      await expect(study).toContainText("No matching evidence in this release");
      if (region === "Monterey Bay") {
        await expect(study).toContainText("342 stipes");
        await expect(study).toContainText("2001-08-16");
        await expect(study).toContainText("2023-11-30");
        await expect(study.locator(".regionalBars button")).toHaveCount(5);
      } else if (region === "Baffin Bay") {
        await expect(study.locator(".regionalBars button")).toHaveCount(12);
        await expect(study.locator("strong")).toHaveText("77%");
        await study.getByRole("button", { name: /Jul ·/ }).tap();
        await expect(study.locator("strong")).toHaveText("0%");
      } else {
        await expect(study).toContainText("17 of 2304 cells");
        await study.locator(".plainCells").tap({ position: { x: 10, y: 10 } });
        await expect(study).toContainText("Gravity prediction");
      }
      await study.getByRole("button", { name: "Close regional evidence" }).tap();
      console.log("Verified regional evidence for", region);
    }
    if (region === "Maldives") {
      const map = page.getByRole("dialog", { name: "Reef map" });
      await page.getByRole("button", { name: /Maldives · Reef map/ }).tap();
      await expect(map.locator("h3")).toHaveText("Coral/Algae");
      await map.getByRole("button", { name: "Reef shape" }).tap();
      await expect(map.locator("h3")).toHaveText("Outer Reef Flat");
      await map.getByText("What can we say about the animals?").tap();
      await expect(map.getByText(/31 km of position uncertainty/)).toBeVisible();
      await expect(map.getByText(/Neither group supplied depths/)).toBeVisible();
      await map.getByRole("button", { name: "Shoreline conflict" }).tap();
      await expect(map.locator("h3")).toHaveText("Shoreline conflict");
      await map.getByRole("button", { name: "Close reef map" }).tap();
      console.log("Verified mapped Maldives reef, shoreline conflict and animal limits");
    }
    if (region === "East Pacific Rise") {
      const archive = page.getByRole("dialog", { name: "Expedition archive" });
      await page.getByRole("button", { name: /Mariana footage/ }).tap();
      const film = archive.locator("video");
      await expect(film).toHaveJSProperty("duration", 30);
      await expect(film).toHaveJSProperty("paused", true);
      await expect(film).toHaveJSProperty("muted", true);
      await expect(archive).toContainText("3284.4 m");
      await film.evaluate((v) => v.play());
      await expect.poll(() => film.evaluate((v) => v.currentTime)).toBeGreaterThan(0.5);
      await archive.getByRole("slider").press("End");
      await expect(film).toHaveJSProperty("paused", true);
      await expect(archive).toContainText("01:46:18 UTC");
      await expect(archive).toContainText("3285.6 m");
      await archive.getByText("Save this moment").tap();
      await expect(archive.getByText("Saved in journal")).toBeVisible();
      await page.route("**/footage/*.webm", (r) => r.fulfill({ status: 410 }));
      await archive.getByRole("button", { name: /Chimney wall/ }).tap();
      await expect(archive.getByRole("alert")).toBeVisible();
      await expect(film).toHaveCount(0);
      await expect(archive.getByText("Save this moment")).toBeDisabled();
      await page.unroute("**/footage/*.webm");
      await archive.getByText("Retry footage").tap();
      await expect(film).toHaveJSProperty("duration", 30);
      await expect(archive).toContainText("3284.9 m");
      await archive.getByRole("button", { name: /Slender spires/ }).tap();
      await expect(film).toHaveJSProperty("duration", 30);
      await expect(archive).toContainText("3293.6 m");
      await archive.getByRole("button", { name: "Close expedition archive" }).tap();
      console.log("Verified NOAA ROVHD playback, UTC, vehicle readings, withdrawal and retry");
      await page.getByRole("button", { name: /View samples/ }).tap();
      const lab = page.locator(".ventLab");
      await expect(lab.locator(".ventMatrix button")).toHaveCount(52);
      await expect(lab.locator(".ventResult b")).toHaveText("2");
      await expect(lab.locator(".ventScale")).toContainText(
        "Found on 2 of 52 surfaces",
      );
      await expect(lab.locator(".ventJourney")).toContainText("2006-12-17");
      await expect(lab.locator(".ventJourney")).toContainText("2007-11-18");
      await expect(lab.locator(".ventJourney")).toContainText("10 °C");
      await lab.getByRole("button", { name: /Next positive/ }).tap();
      await expect(lab.locator(".ventResult b")).toHaveText("1");
      await expect(lab.locator(".ventJourney")).toContainText("3.1 °C");
      await lab.getByRole("button", { name: /Next zero/ }).tap();
      await expect(lab.locator(".ventResult b")).toHaveText("0");
      await lab.getByRole("button", { name: /Missing °C/ }).tap();
      await expect(lab.locator(".ventJourney")).toContainText("Unreported");
      for (const name of ["Polychaeta", "Polynoidae"])
        await expect(
          lab.locator(".ventSelect option").filter({ hasText: name }),
        ).toHaveCount(2);
      await lab.getByRole("button", { name: "Close samples" }).tap();
      console.log(
        "Verified WHOI sampler comparisons, paired dates, zero counts and missing temperatures",
      );
    }
    const next = page.getByRole("button", { name: "Next stop" });
    await expect(next).toBeVisible({ timeout: 15000 });
    await next.tap();
    await next.tap();
    await expect(page.locator(".diveText h2")).toHaveText(stop);
    await page.getByRole("button", { name: "Take photo" }).tap();
    await expect(page.locator(".photoNotes h2")).toHaveText(stop);
    await page.getByRole("button", { name: "Close photography" }).tap();
    await page.getByRole("link", { name: "Ecosystems", exact: true }).tap();
  }
  console.log("Verified five illustrated habitat routes and camera stops");
  await page.goto(base + "#deep");
  const mesaLaunch = page.getByRole("button", { name: /Watch Atlantic footage/ });
  await mesaLaunch.tap();
  await expect(windowFilm).toContainText("Stetson Mesa South");
  await expect(windowFilm.locator("video")).toHaveJSProperty("duration",60);
  await windowFilm.getByText("Pale branches").tap();
  await expect(windowFilm.getByRole("slider")).toHaveValue("55");
  await expect(windowFilm.locator(".rovPanel")).toContainText("15:18:01 UTC");
  await windowFilm.getByRole("button",{name:/Play all/}).tap();
  for (const [title,gap] of [["Golden branches","13:39"],["A forest of spines","06:41"]]){
    const player=windowFilm.locator("video");
    await expect(player).toHaveJSProperty("paused",false);
    await player.evaluate(v=>{v.currentTime=v.duration-0.25});
    await expect(windowFilm.locator("h3")).toHaveText(title);
    await expect(windowFilm.locator(".rovSeries")).toContainText(gap+" omitted");
  }
  await expect(windowFilm.locator("video")).toHaveJSProperty("paused",false);
  await windowFilm.getByText("Stop sequence").tap();
  await expect(windowFilm.locator("video")).toHaveJSProperty("paused",true);
  await expect(windowFilm).toContainText("729.3 m");
  await expect(windowFilm.locator(".rovSlate")).toBeHidden();
  const mesaVideo = windowFilm.locator("video");
  await expect(mesaVideo).toHaveJSProperty("muted", true);
  await mesaVideo.evaluate((v) => v.play());
  await expect.poll(() => mesaVideo.evaluate((v) => v.currentTime)).toBeGreaterThan(0.5);
  await windowFilm.getByText("Wide view").tap();
  await expect(windowFilm.locator(".rovStill img")).toBeVisible();
  await expect(mesaVideo).toHaveJSProperty("paused", true);
  await expect(windowFilm.getByRole("slider")).toHaveValue("5");
  await windowFilm.getByText("Close-up").tap();
  await expect(windowFilm.getByRole("slider")).toHaveValue("24");
  await windowFilm.getByRole("button", { name: "Return to film" }).tap();
  await expect(windowFilm.locator(".rovStill")).toHaveCount(0);
  await windowFilm.getByRole("slider").press("End");
  await expect(windowFilm).toContainText("15:39:25 UTC");
  await windowFilm.getByText("Save this moment").tap();
  await expect(windowFilm.getByText("Saved in journal")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(windowFilm).toBeHidden();
  await expect(page.locator(".deepStory h1")).toHaveText("White branches");
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  const mesaEntry = page.locator(".logItem").filter({ hasText: "A forest of spines" }).first();
  await mesaEntry.locator("summary").first().tap();
  const route = await mesaEntry.getByRole("link", { name: /Open pinned data/ }).getAttribute("href");
  expect(route).toContain("cut=2&second=29#deep");
  await page.goto(base + route);
  await expect(windowFilm).toContainText("15:39:25 UTC");
  await expect(windowFilm.locator("video")).toHaveJSProperty("duration", 30);
  await windowFilm.getByLabel("Close expedition archive").tap();
  await page.goto(base+"?study=rov&film=18d01eebe971e2e2824f390a2004a3c81181f6d001a9b20d6110a8512deb69ea&cut=0&second=29#deep");
  await expect(windowFilm.locator("h3")).toHaveText("A forest of spines");
  await expect(windowFilm).toContainText("15:39:25 UTC");
  await windowFilm.getByLabel("Close expedition archive").tap();
  console.log("Verified Stetson Mesa sequence, time gaps, stills, journal and legacy link");
  await page.goto(base + "#deep");
  await expect(page.locator(".deepStory h1")).toHaveText("White branches");
  await page.getByRole("button", { name: "Take photo" }).tap();
  await expect(page.locator(".photoNotes h2")).toHaveText("White branches");
  await page.getByRole("button", { name: "Close photography" }).tap();
  for (const [depth, title, id, review] of [
    [355, "Living wall", 212, false],
    [421, "Solitary cups", 1236, true],
    [506, "An empty shell", 1221, true],
    [636, "One last colony", 1453, false],
  ]) {
    await page.getByRole("button", { name: "Descend", exact: true }).tap();
    await page.getByRole("button", { name: "Find signal" }).tap();
    await expect(page.locator(".deepStory h1")).toHaveText(title);
    await expect(page.locator(".deepStory output")).toHaveText(depth + " m");
    await expect(page.locator(".deepStory small")).toContainText(
      review ? "Needs review" : "Coral detected",
    );
    await expect(
      page.getByRole("link", { name: "View record" }),
    ).toHaveAttribute("href", new RegExp("id=" + id + "&"));
  }
  await page.getByRole("button", { name: "Descend", exact: true }).tap();
  await expect(page.locator(".deepStory h1")).toHaveText("Beyond the survey");
  await expect(page.locator(".deepStory output")).toHaveText("705 m");
  await page.getByRole("button", { name: "Expedition journal" }).tap();
  await expect(page.locator(".logRoute")).toContainText("Deepest stop · 705 m");
  await expect(page.locator(".logItem")).toHaveCount(6);
  await expect(page.locator(".logTrail")).toContainText("Living wall");
  await page.getByRole("button", { name: "Close journal" }).tap();
  await page.getByRole("link", { name: "Check square" }).tap();
  await expect(page).toHaveURL(/cell=1073(?:,|%2C)9414/);
  await page.getByRole("button", { name: /Compare cells ·/ }).tap();
  await expect(
    page.getByText("No records in this release for this cell"),
  ).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  console.log("Verified deep descent, review records and empty 500 m cell");
  await page.goto(base + "#reef");
  await page.getByRole("button", { name: "Look closer" }).tap();
  await expect(page.locator(".reefCopy")).toContainText("2008-11-06");
  for (const [name, depth, species] of [
    ["Hake", "160–200 m", "Merluccius merluccius"],
    ["Squid", "86 m", "Loligo vulgaris"],
  ]) {
    await page.getByRole("button", { name }).tap();
    await expect(page.locator(".reefCopy")).toContainText(depth);
    if (name === "Squid") {
      const lamp = page.getByRole("button", { name: "Dive light" });
      await lamp.press("Enter");
      await expect(page.locator(".reefCopy")).toContainText(
        "turning the light back on",
      );
      await lamp.press("Enter");
      await expect(page.locator(".reefCopy")).toContainText("hold still");
    }
    await page.getByRole("button", { name: "Look closer" }).tap();
    await expect(page.locator(".reefMarker")).toHaveCSS("opacity", "1");
    if (name === "Squid") {
      await page
        .getByRole("button", { name: "Open encyclopedia · Loligo vulgaris" })
        .tap();
      const guide = page.locator(".eco");
      await expect(guide.locator(".ecoCoord")).toContainText("Cell 1 of");
      await expect(guide.locator(".ecoTag")).toContainText("Discovered");
      await expect(guide.locator(".ecoRegion")).toContainText("Lamarck");
      await guide.getByRole("button", { name: "Next cell" }).press("Enter");
      await expect(guide.locator(".ecoCoord")).toContainText("Cell 2 of");
      await guide.getByRole("button", { name: "Close encyclopedia" }).tap();
    }
    const record = page.getByRole("link", { name: "View record" });
    const link = new URL(await record.getAttribute("href"), base);
    await expect(link.searchParams.get("snapshot")).toMatch(/^[a-f0-9]{64}$/);
    await record.tap();
    await expect(page.locator("h3 em")).toHaveText(species);
    await expect(page.locator(".life")).toContainText(
      link.searchParams.get("record"),
    );
    await page.goto(base + "#reef");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  const swimButton = (name) => page.getByRole("button", { name, exact: true });
  await swimButton("Dive moments").tap();
  const moments = page.getByRole("dialog", { name: "Dive moments" });
  await expect(moments).toContainText("Still previews");
  await swimButton("Preview Passing shadow").tap();
  await expect(page.locator(".momentNow")).toContainText("Passing shadow");
  await swimButton("Dive moments").tap();
  await expect(moments).toContainText("0 of 3 appeared");
  await swimButton("Preview Glass bells").tap();
  await expect(page.locator(".momentNow")).toContainText("Glass bells");
  await swimButton("Free swim").tap();
  await expect(page.locator(".momentNow")).toBeEmpty();
  await swimButton("Dive moments").press("Enter");
  await swimButton("Preview Blue tide").press("Enter");
  await expect(page.locator(".momentNow")).toContainText("Blue tide");
  await swimButton("Take photo").tap();
  await expect(page.locator(".photoMoment")).toContainText("Moment preview");
  await swimButton("Save to album").tap();
  await expect(page.locator(".photoRoom")).toBeHidden();
  await swimButton("Expedition album").tap();
  await expect(page.locator(".photoShelf button")).toHaveCount(1);
  await page.locator(".photoShelf button").tap();
  await swimButton("Open dive chapter").tap();
  await page.locator(".logShots button").first().tap();
  const enlarged = page.getByRole("dialog", { name: "Chapter photos" });
  await expect(enlarged).toContainText("Blue tide");
  await expect(enlarged.locator(".savedScience > summary")).toContainText("Fiction");
  await swimButton("Back to journal").tap();
  await swimButton("Back to photo").tap();
  await expect(page.locator(".photoMoment")).toContainText("Moment preview");
  await swimButton("Close photography").tap();
  await swimButton("Dive moments").tap();
  await swimButton("Clear scene").tap();
  await expect(page.locator(".momentNow")).toBeEmpty();
  await swimButton("Guide me").tap();
  for (const species of [
    "Cold-water coral",
    "European hake",
    "European squid",
  ]) {
    await expect(page.locator(".swimInfo strong")).toHaveText(species);
    if (species !== "European squid") await swimButton("Next signal").tap();
  }
  await expect(page.locator(".swimInfo")).toContainText("3 / 3 discovered");
  await swimButton("Inspect").tap();
  await expect(page.locator(".reefMarker")).toHaveCSS("opacity", "1");
  await swimButton("Resume swim").tap();
  await expect(page.locator(".swimInfo strong")).toHaveText("European squid");
  await swimButton("Meadow").tap();
  await swimButton("Guide me").tap();
  for (const name of ["Salema", "Rainbow wrasse", "Neptune grass"]) {
    await expect(page.locator(".swimInfo strong")).toHaveText(name);
    if (name !== "Neptune grass") await swimButton("Next signal").tap();
  }
  await expect(page.locator(".swimInfo")).toContainText("3 / 3 discovered");
  await swimButton("Inspect").tap();
  await expect(page.locator(".reefMarker")).toHaveCSS("opacity", "1");
  await expect(page.getByRole("link", { name: /Sea sparkle/ })).toHaveCount(0);
  const links = [];
  for (const [name, species, depth] of [
    ["Grass", "Posidonia oceanica", "4–6 m"],
    ["Salema", "Sarpa salpa", "5–10 m"],
    ["Wrasse", "Coris julis", "5–10 m"],
  ]) {
    await page
      .locator(".reefStops")
      .getByRole("button", { name: new RegExp(name) })
      .tap();
    await expect(page.locator(".reefCopy")).toContainText(depth);
    await expect(page.locator(".reefCopy em")).toHaveText(species);
    links.push([
      species,
      await page
        .getByRole("link", { name: "View record" })
        .getAttribute("href"),
    ]);
  }
  // Sample the composited water between the header and the species card.
  // The drawing buffer is cleared after presentation, so read a screenshot.
  async function waterBrightness() {
    const png = await page.screenshot({
      clip: { x: 70, y: 140, width: 230, height: 205 },
    });
    return page.evaluate(async (data) => {
      const img = new Image();
      img.src = "data:image/png;base64," + data;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const rgba = ctx.getImageData(0, 0, img.width, img.height).data;
      let total = 0;
      for (let i = 0; i < rgba.length; i += 4)
        total += rgba[i] + rgba[i + 1] + rgba[i + 2];
      return total / (img.width * img.height * 3);
    }, png.toString("base64"));
  }
  const day = await waterBrightness();
  await swimButton("Dive light").tap();
  await expect.poll(waterBrightness).toBeLessThan(day * 0.8);
  expect(await waterBrightness()).toBeGreaterThan(5);
  expect(shaderErrors).toEqual([]);
  const glow = page.getByRole("link", { name: /Sea sparkle · 27 m/ });
  await expect(glow).toBeVisible();
  links.push(["Noctiluca scintillans", await glow.getAttribute("href")]);
  await swimButton("Canyon").tap();
  await expect(glow).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const [species, href] of links) {
    const url = new URL(href, base);
    expect(url.searchParams.get("snapshot")).toMatch(/^[a-f0-9]{64}$/);
    await page.goto(url.href);
    await expect(page.locator("h3 em")).toHaveText(species);
    await expect(page.locator(".life")).toContainText(
      url.searchParams.get("record"),
    );
  }
  console.log(
    "Verified meadow swim, three daylight records and hidden sea sparkle",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  console.log("Verified 3D encounters, free swim and regional record links");
  for (const revision of revisions.filter((r) => r !== current.revision)) {
    await switchTo(revision);
    await page.goto(pinned);
    await expect(
      page.getByText(/differs from the current release/),
    ).toBeVisible();
    await expect(page).toHaveURL(pinned);
  }
  if (revisions.length === 1)
    console.warn("Only one retained release. Rollback untested.");
  await switchTo(current.revision);
  await page.getByRole("button", { name: "Observations", exact: true }).click();
  await page.getByLabel("Original row number").fill("57");
  await page.getByRole("button", { name: "Find row" }).click();
  await expect(
    page.getByRole("heading", { name: "Observation #56" }),
  ).toBeVisible();
  await expect(page.getByText("56, 57", { exact: true })).toBeVisible();
  await expect(page.locator(".rowExplanation")).toContainText(
    "Original rows 56, 57 are identical",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("#record-56")).toBeFocused();
  const start = page.getByRole("button", { name: "Start here" });
  await start.click();
  await page.getByRole("button", { name: /survey records/ }).click();
  await page.getByText(/Try a surveyed/).click();
  const compared = page.locator("aside .comparison");
  await expect(compared.first()).toContainText("with detections");
  await expect(compared.last()).toContainText("No records in this release");
  await page.getByLabel("Dive ID").fill("R2K_P01");
  await expect(compared.first()).toContainText("hidden by filters");
  await expect(compared.last()).toContainText("No records in this release");
  await page.goto(base + "?view=atlas");
  await start.click();
  await page.getByRole("button", { name: /sites could we revisit/ }).click();
  await expect(page.getByLabel("Ranked cell")).toHaveValue("1065,9422");
  await expect(page.locator(".frontier article b")).toHaveText("Rank 1 of 90");
  await expect(page.locator(".frontNumbers strong")).toHaveText([
    "1",
    "945",
    "2008-11-06",
  ]);
  await expect(page.locator(".frontier article")).toContainText(
    "2 dives · 1096 accepted · 2008-11-07",
  );
  await page.getByRole("button", { name: "Save as question" }).click();
  await page.getByLabel("Investigation title").fill("Pilot revisit");
  await page.getByRole("button", { name: "Add question" }).click();
  await page.getByRole("button", { name: "Save investigation" }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await page.getByRole("button", { name: /Open pinned map/ }).click();
  await expect(page).toHaveURL(new RegExp("release=" + current.revision));
  await expect(page.getByLabel("Ranked cell")).toHaveValue("1065,9422");
  await page.getByRole("button", { name: /Latest record/ }).click();
  await expect(page.locator(".detail")).toContainText("2008-11-06");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Next candidate" }).press("Enter");
  await expect(page.getByLabel("Ranked cell")).not.toHaveValue("1065,9422");
  console.log("Verified real 500 m frontier and 1 km sensitivity");
  await page.goto(base + "?view=expedition");
  await expect(page.locator(".dates button")).toHaveCount(8);
  await expect(page.locator(".lognotes > a")).toHaveCount(2);
  await expect(page.locator(".logdetail")).toContainText("562 observations");
  await page.getByRole("link", { name: /Explore this dive/ }).click();
  await expect(page.locator(".stats strong").first()).toHaveText("562");
  console.log("Verified expedition link and CALADU survey count");
  for (const url of [
    "?explore=world",
    "?explore=lion",
    "?explore=monterey",
    "?view=dive",
  ]) {
    await page.goto(base + url);
    await expect(
      page.locator(url.includes("dive") ? ".dslice" : ".life canvas").first(),
    ).toBeVisible();
    console.log("Loaded", url);
  }
  await page.goto(base + "?view=atlas");
  await start.click();
  await page.getByRole("link", { name: /habitats does the model/ }).click();
  await expect(page.getByText("Predicted habitats · Key")).toBeVisible();
  for (const layer of ["Habitat", "Confidence"]) {
    await page.getByRole("button", { name: layer, exact: true }).click();
    await expect(page.locator(".mapstatus")).toHaveCount(0);
    await expect(page.getByText("1,447 selected OBIS records")).toBeVisible();
    if (layer === "Habitat") {
      await page.getByText("Predicted habitats · Key").click();
      const entries = page.locator(".habitatKey li");
      await expect(entries).toHaveCount(30);
      await page.getByLabel("Search habitat key").fill("upper lower sediment");
      await expect(entries).toHaveCount(2);
      await page.getByRole("button", { name: "Original legend" }).click();
      await expect
        .poll(() =>
          page
            .getByAltText("MSFD benthic broad habitat types legend")
            .evaluate((img) => img.naturalWidth),
        )
        .toBeGreaterThan(0);
    } else {
      await expect(page.getByText("Model confidence")).toBeVisible();
    }
  }
  await page.getByLabel("Search species").fill("Lophelia pertusa");
  await page.getByRole("button", { name: /Desmophyllum pertusum/ }).click();
  await page.getByText("Taxonomic source").click();
  await expect(
    page.getByRole("link", { name: /WoRMS · 1245747/ }),
  ).toHaveAttribute("href", /taxdetails&id=1245747/);
  console.log("Verified habitat, confidence, legend and local WoRMS synonym");
  await page.goto(base + "?explore=world");
  await page.getByLabel("Find a seafloor feature").fill("Challenger Deep");
  await page.getByRole("button", { name: "Challenger Deep" }).click();
  await expect(page.locator(".terrainScene")).toContainText("-10,719 m");
  await expect(page.locator(".terrainScene")).toContainText(
    "Multibeam · TID 11",
  );
  await page.reload();
  await expect(page.locator(".terrainTitle")).toContainText("Challenger Deep");
  await page.getByRole("button", { name: "3D" }).click();
  await expect(page.getByRole("button", { name: "3D" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  console.log(
    "Verified gazetteer, GEBCO signed sample and source type, reload and flat contours",
  );
  await page.goto(base + "?study=fin#arctic");
  const station = page.getByRole("dialog", { name: "Whale field station" });
  await expect(station.locator(".tagChoices button")).toHaveCount(4);
  await expect(station).toContainText("Fix 1 of 61");
  await station.getByText("Last fix", { exact: true }).click();
  await expect(station).toContainText("47.9° S · 81.3° W");
  await station.getByText("Hydrophone", { exact: true }).click();
  const recording = station.locator("audio");
  await expect(recording).toHaveJSProperty("duration", 15);
  await expect(recording).toHaveJSProperty("paused", true);
  await expect(recording).toHaveJSProperty("muted", true);
  await recording.evaluate((audio) => audio.play());
  await expect.poll(() => recording.evaluate((a) => a.currentTime)).toBeGreaterThan(0.1);
  await station.getByText("Tag tracks", { exact: true }).click();
  await expect(recording).toHaveCount(0);
  await expect(station).toContainText("Fix 61 of 61");
  await page.route("**/sound/*.wav", (route) => route.fulfill({ status: 410 }));
  await station.getByText("Hydrophone", { exact: true }).click();
  await expect(station.getByRole("alert")).toContainText("Recording unavailable");
  await expect(recording).toHaveCount(0);
  await page.unroute("**/sound/*.wav");
  await station.getByText("Retry recording").click();
  await expect(recording).toHaveJSProperty("duration", 15);
  console.log("Verified fin whale positions, independent Folger Deep audio and withdrawal");
  await page.goto(base + "?view=sound");
  for (const name of [
    "Folger Deep",
    "ODP 1364A",
    "Strait of Georgia Central",
  ]) {
    await page.getByRole("button", { name: "Map · " + name }).click();
    const audio = page.locator("audio");
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Play", exact: true }),
    ).toBeEnabled();
    await expect(audio).toHaveJSProperty("muted", true);
    await expect(audio).toHaveJSProperty("paused", true);
    await expect(audio).toHaveJSProperty("duration", 15);
    await expect(audio).toHaveJSProperty("playbackRate", 1);
    await expect(page.locator(".acPlot img")).toBeVisible();
    await page.getByRole("button", { name: "Play", exact: true }).click();
    await expect
      .poll(() => audio.evaluate((a) => a.currentTime))
      .toBeGreaterThan(0.1);
  }
  await page.getByRole("button", { name: "Map · Upper Slope South" }).click();
  await expect(page.locator("audio")).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Station metadata only")).toBeVisible();
  console.log("Verified three muted recordings and a metadata-only deployment");
  for (const [site, records, visits] of [
    ["lion", "1,442", "288"],
    ["monterey", "20,656", "1,071"],
  ]) {
    await page.goto(base + "?explore=" + site + "&through=2009");
    const stats = page.locator(".timeStats b");
    await expect(stats).toHaveText(
      site === "lion" ? ["1,083", "115"] : ["15,947", "910"],
    );
    await page.getByRole("slider", { name: "Observation year" }).press("End");
    await expect(stats).toHaveText([records, visits]);
    console.log("Verified observation years and event counts", site);
  }
  await page.goto(base + "?view=expedition");
  await page.setViewportSize({ width: 320, height: 740 });
  const launch = page.getByRole("button", { name: "Notebook" });
  await expect(launch).toBeVisible();
  expect(
    await launch.evaluate(
      (el) =>
        el.getBoundingClientRect().bottom <=
        el.closest("header").getBoundingClientRect().bottom,
    ),
  ).toBe(true);
  await launch.tap();
  await page.getByLabel("Investigation title").fill("Offline check");
  await page.getByRole("button", { name: "Add dive" }).click();
  await page.getByRole("button", { name: "Save investigation" }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add dive" })).toBeDisabled();
  await page.getByText("Files & privacy").tap();
  await expect(
    page.getByRole("link", { name: /Open offline notebook/ }),
  ).toBeVisible();
  // A flaky host can respond with an error page instead of going offline.
  await context.route(base + "?view=notebook", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  const recovered = await context.newPage();
  const response = await recovered.goto(base + "?view=notebook");
  expect(response.fromServiceWorker()).toBe(true);
  await expect(recovered.getByLabel("Investigation title")).toHaveValue(
    "Offline check",
  );
  await recovered.close();
  await context.unroute(base + "?view=notebook");
  await page.context().setOffline(true);
  const offline = await page.context().newPage();
  await offline.goto(base + "?view=notebook");
  await expect(offline.getByLabel("Investigation title")).toHaveValue(
    "Offline check",
  );
  await expect(offline.getByText(/562 filtered records/)).toBeVisible();
  await offline.getByLabel("Research notes").fill("Written offline");
  await offline.getByRole("button", { name: "Save investigation" }).click();
  await expect(offline.getByText("Saved on this device.")).toBeVisible();
  await offline.reload();
  await expect(offline.getByLabel("Research notes")).toHaveValue(
    "Written offline",
  );
  console.log("Verified offline notebook navigation, editing and persistence");
  expect(external).toEqual([]);
} finally {
  await browser?.close();
  await server?.close();
  await rm(dir, { recursive: true, force: true });
}
