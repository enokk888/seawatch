import type { Region } from "../contracts/life";

// Curatorial targets, never displayed as measured depths.
export function encounters(region: Region, revision: string) {
  return (
    [
      ["hake", 126484, 180],
      ["squid", 140271, 85],
      ["salema", 127064, 6],
      ["wrasse", 126963, 6],
      ["grass", 145794, 6],
      ["sparkle", 109921, 27],
    ] as const
  ).flatMap(([kind, id, target]) => {
    const species = region.taxa.find((t) => t.id === id);
    if (!species) return [];
    const candidates = region.rows.filter((r) => r.taxon === id);
    const [first] = candidates
      .flatMap((r) =>
        r.lo === null || r.hi === null || r.flags.length
          ? []
          : [
              {
                r,
                delta: Math.abs((r.lo + r.hi) / 2 - target),
                depth: r.lo === r.hi ? String(r.lo) : `${r.lo}–${r.hi}`,
              },
            ],
      )
      .sort(
        (a, b) =>
          a.delta - b.delta ||
          Number(a.r.id > b.r.id) - Number(a.r.id < b.r.id),
      );
    if (!first) return [];
    return [
      {
        kind,
        name: species.name,
        row: first.r,
        source: region.sources?.[first.r.source],
        revision,
        depth: first.depth,
        date: first.r.date || "Undated",
        count: candidates.length,
        href:
          "?" +
          new URLSearchParams({
            explore: "lion",
            snapshot: revision,
            taxon: String(id),
            record: first.r.id,
          }),
      },
    ];
  });
}
