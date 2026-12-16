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
  const page = await browser.newPage();
  const base = "http://127.0.0.1:4192/";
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
    await page.goto(base);
    await expect(page.locator(".stats strong").first()).toHaveText("38,921");
    await expect(page).toHaveURL(new RegExp("release=" + revision));
    console.log("Verified", revision);
  };
  await switchTo(current.revision);
  const pinned = page.url();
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
  await page.keyboard.press("Escape");
  await expect(page.locator("#record-56")).toBeFocused();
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
  expect(external).toEqual([]);
} finally {
  await browser?.close();
  await server?.close();
  await rm(dir, { recursive: true, force: true });
}
