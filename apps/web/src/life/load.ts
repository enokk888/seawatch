import {
  download,
  verifiedBytes,
} from "../../../../packages/contracts/download";
import { decodeGrid } from "../../../../packages/science/world";
import {
  lifeManifest,
  lifeRegion,
  gazetteer,
  type Manifest,
} from "../../../../packages/contracts/life";
import type { Site } from "../../../../packages/science/life";
export async function payload(name: string, signal?: AbortSignal) {
  if (!/^[a-f0-9]{64}\.(?:png|jpg|json|bin)$/.test(name))
    throw Error("Invalid snapshot");
  return verifiedBytes(`/life/${name}`, signal);
}
export async function picture(name: string, signal?: AbortSignal) {
  return createImageBitmap(new Blob([await payload(name, signal)]));
}
export async function openSite(site: Site, signal?: AbortSignal) {
  const pinned = new URLSearchParams(location.search).get("snapshot");
  const file: string =
    pinned !== null
      ? `${pinned}.json`
      : (
          await (
            await download("/life/latest.json", { pointer: true, signal })
          ).json()
        ).file;
  const meta = lifeManifest.parse(
    JSON.parse(new TextDecoder().decode(await payload(file, signal))),
  );
  const revision = file.split(".")[0];
  if (site === "world") return { meta, revision, region: null };
  const data = await payload(meta.regions[site], signal);
  const stream = new Blob([data])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const region = lifeRegion.parse(await new Response(stream).json());
  return { meta, revision, region };
}

export async function unzip(name: string) {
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
