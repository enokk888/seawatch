import { decodeGrid } from "../../../../packages/science/world";
import {
  lifeManifest,
  lifeRegion,
  gazetteer,
  type Manifest,
} from "../../../../packages/contracts/life";
import type { Site } from "../../../../packages/science/life";
async function payload(name: string) {
  if (!/^[a-f0-9]{64}\.(?:png|jpg|json|bin)$/.test(name))
    throw Error("Invalid snapshot");
  const response = await fetch(`/life/${name}`);
  if (!response.ok) throw Error("Missing asset");
  const data = await response.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  if (!name.startsWith(digest)) throw Error("Damaged asset");
  return data;
}
export async function picture(name: string) {
  const bitmap = await createImageBitmap(new Blob([await payload(name)]));
  return bitmap;
}
export async function openSite(site: Site) {
  const pinned = new URLSearchParams(location.search).get("snapshot");
  const file: string = pinned
    ? `${pinned}.json`
    : (await (await fetch("/life/latest.json", { cache: "no-store" })).json())
        .file;
  const meta = lifeManifest.parse(
    JSON.parse(new TextDecoder().decode(await payload(file))),
  );
  const revision = file.split(".")[0];
  if (site === "world") return { meta, revision, region: null };
  const data = await payload(meta.regions[site]);
  const stream = new Blob([data])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const region = lifeRegion.parse(await new Response(stream).json());
  return { meta, revision, region };
}

async function unzip(name: string) {
  const bytes = await payload(name);
  return new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
  );
}
export async function worldData(world: NonNullable<Manifest["world"]>) {
  const [grid, places] = await Promise.all([
    unzip(world.grid)
      .then((r) => r.arrayBuffer())
      .then(decodeGrid),
    unzip(world.places)
      .then((r) => r.json())
      .then((data) => gazetteer.parse(data)),
  ]);
  return { grid, places };
}
