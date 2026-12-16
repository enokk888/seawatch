import { useEffect, useMemo, useState } from "react";
import {
  Waves,
  ArrowDownToLine,
  Globe2,
  Map as MapIcon,
  Fish,
  BookOpen,
  ChevronRight,
  ArrowLeft,
  Search,
  X,
  MapPin,
  ExternalLink,
  Shell,
  Leaf,
  Star,
  Flower2,
  Share2,
} from "lucide-react";
import type { Occurrence, Species } from "../../../../packages/contracts/life";
import {
  cooccurring,
  match,
  pigments,
  range,
  regions,
  sites,
  type Site,
} from "../../../../packages/science/life";
import { openSite } from "./load";
import { SeaMap, type Layer } from "./Map";
import { Globe } from "./Globe";
import "./life.css";

const params = new URLSearchParams(location.search);
const route = params.get("explore");
const site: Site = route === "lion" || route === "monterey" ? route : "world";
const area = sites[site];
const fmt = (n: number) => n.toLocaleString("en-US");
type Data = Awaited<ReturnType<typeof openSite>>;
const icons = {
  "Plants & algae": Leaf,
  Animals: Fish,
  Corals: Flower2,
  Sponges: Shell,
  Plankton: Star,
};
function SymbolIcon({ t }: { t: Species }) {
  const Icon = icons[t.group];
  return (
    <span className="badge" style={{ color: pigments[t.group] }}>
      <Icon />
    </span>
  );
}

function Guide({ meta, region, revision }: Data) {
  const modes: (Layer | "Globe")[] =
    site === "world"
      ? ["Globe", "Relief", "Origins"]
      : site === "lion"
        ? ["Relief", "Habitat", "Confidence"]
        : ["Relief"];
  const [layer, change] = useState(
    modes.find((x) => x === params.get("layer")) ?? modes[0],
  );
  const [term, search] = useState(params.get("q") || "");
  const [group, filter] = useState(params.get("group") || "All");
  const [id, choose] = useState(Number(params.get("taxon")));
  const [drawer, open] = useState(false);
  const [credit, showCredits] = useState(false);
  const [near, inspect] = useState<Occurrence[]>(
    () => region?.rows.filter((r) => r.id === params.get("record")) ?? [],
  );
  const [index, step] = useState(0);
  const [copied, copy] = useState("");
  const selected = near[index];
  const taxa = useMemo(
    () => new Map(region?.taxa.map((t) => [t.id, t])),
    [region],
  );
  const species = taxa.get(id);
  const totals = useMemo(() => {
    const m = new Map<number, Occurrence[]>();
    for (const r of region?.rows ?? []) {
      if (!m.has(r.taxon)) m.set(r.taxon, []);
      m.get(r.taxon)?.push(r);
    }
    return m;
  }, [region]);
  const groups = ["All", ...new Set(region?.taxa.map((t) => t.group))];
  const visible = useMemo(
    () =>
      Array.from(taxa.values())
        .filter((t) =>
          species
            ? t === species
            : (group === "All" || group === t.group) && match(t, term),
        )
        .sort(
          (a, b) =>
            (totals.get(b.id)?.length || 0) - (totals.get(a.id)?.length || 0),
        ),
    [taxa, term, group, species, totals],
  );
  const rows = useMemo(
    () => visible.flatMap((t) => totals.get(t.id) ?? []),
    [visible, totals],
  );
  const together = useMemo(
    () => (species && region ? cooccurring(region.rows, species.id) : []),
    [species, region],
  );
  const records = selected ? taxa.get(selected.taxon) : null;
  const source = selected && region?.sources[selected.source];
  function link(key: Site) {
    return `?explore=${key}&snapshot=${revision}`;
  }
  function reset() {
    inspect([]);
    step(0);
    showCredits(false);
    document.querySelector("aside")?.scrollTo(0, 0);
  }
  function focus(key: number) {
    reset();
    choose(key);
    if (!key) {
      search("");
      filter("All");
    }
    open(true);
  }
  useEffect(() => {
    const q = new URLSearchParams({ explore: site, snapshot: revision, layer });
    if (species) q.set("taxon", String(species.id));
    else if (region) {
      q.set("q", term);
      q.set("group", group);
    }
    if (selected) q.set("record", selected.id);
    document.title = `SeaWatch · ${species?.name ?? area.title}`;
    history.replaceState(null, "", `?${q}`);
    copy("");
  }, [species, region, term, group, revision, layer, selected]);
  return (
    <div className="life">
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <nav>
          <a href="/">
            <MapIcon />
            Canyon
          </a>
          <a href={link("world")} className={!region ? "current" : ""}>
            <Globe2 />
            World
          </a>
          <a
            href={link(region ? site : "lion")}
            className={region ? "current" : ""}
          >
            <Fish />
            Life
          </a>
          <a href="?view=dive">
            <ArrowDownToLine />
            Dive
          </a>
          <button
            type="button"
            onClick={() => {
              reset();
              showCredits(true);
              open(true);
            }}
          >
            <BookOpen />
            Sources
          </button>
        </nav>
        <button
          type="button"
          className="share"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              copy("Copied");
            } catch {
              window.prompt("Copy atlas link", location.href);
            }
          }}
        >
          <Share2 />
          {copied || "Share"}
        </button>
      </header>
      <main>
        <aside className={drawer ? "open" : ""}>
          <button
            type="button"
            aria-label="Close guide"
            className="mobile close"
            onClick={() => open(false)}
          >
            <X />
          </button>
          <div className="eyebrow">
            <MapPin />
            {area.ocean}
          </div>
          <h1>{area.title}</h1>
          {meta.synthetic && <p className="warning">Synthetic demo data</p>}
          {region && (
            <div className="regional">
              <a className={site === "lion" ? "on" : ""} href={link("lion")}>
                Gulf of Lion
              </a>
              <a
                className={site === "monterey" ? "on" : ""}
                href={link("monterey")}
              >
                Monterey Bay
              </a>
            </div>
          )}
          {credit ? (
            <section>
              <button
                type="button"
                className="link"
                onClick={() => showCredits(false)}
              >
                <ArrowLeft />
                Back to guide
              </button>
              <h3>Sources & scope</h3>
              <a href="https://www.gebco.net/data-products/gridded-bathymetry-data">
                GEBCO Bathymetric Compilation Group 2026 (2026) <ExternalLink />
              </a>
              <p>
                GEBCO_2026 Grid · shaded relief and TID web maps. Regional
                contrast adjusted. For research only. Unsuitable for navigation.
              </p>
              {site === "lion" && (
                <>
                  <a href="https://emodnet.ec.europa.eu/en/seabed-habitats">
                    EMODnet Seabed Habitats <ExternalLink />
                  </a>
                  <p>
                    EUSeaMap 2025 MSFD broad habitats and classification
                    confidence. CC BY 4.0. Confidence classes recoloured. These
                    are model outputs.
                  </p>
                </>
              )}
              {region && (
                <>
                  <a href="https://www.marinespecies.org/about.php">
                    WoRMS Editorial Board · taxonomy <ExternalLink />
                  </a>
                  <p>
                    Names matched by AphiaID. Original labels are preserved with
                    each record. {region.review.length} unmatched taxon IDs
                    {region.review.length
                      ? ` · ${region.review.join(", ")}`
                      : ""}
                    .
                  </p>
                  <h3>
                    {site === "lion"
                      ? "OBIS · Gulf of Lion"
                      : "NOAA · Deep Sea Coral Research and Technology Program"}
                  </h3>
                  <p>
                    Curated selection only. {fmt(region.rows.length)} records
                    included. {fmt(region.excluded.rights || 0)} excluded by
                    licence and {fmt(region.excluded.outsideSelection || 0)}{" "}
                    outside the selection. These counts describe records. The
                    survey and biodiversity archive stay separate to avoid
                    counting the same observation twice.
                  </p>
                  {Object.entries(region.sources).map(([k, s]) => (
                    <details key={k}>
                      <summary>{s.title}</summary>
                      <p>{s.credit}</p>
                      <small>{s.license}</small>
                      <a href={s.url}>
                        Dataset <ExternalLink />
                      </a>
                    </details>
                  ))}
                </>
              )}
              <code>Snapshot {revision.slice(0, 12)}</code>
            </section>
          ) : !region ? (
            <section>
              <h2>Expeditions</h2>
              <p>
                Pick a region to explore its recorded marine life. The rest of
                the map shows seafloor relief.
              </p>
              {regions
                .filter((k) =>
                  `${sites[k].title} ${sites[k].ocean}`
                    .toLowerCase()
                    .includes(term.toLowerCase()),
                )
                .map((k) => (
                  <a key={k} className="expedition" href={link(k)}>
                    <img src={`/life/${meta.images[k]}`} alt="" />
                    <span>
                      <b>{sites[k].title}</b>
                      <small>
                        {sites[k].provider} · {sites[k].ocean}
                      </small>
                    </span>
                    <ChevronRight />
                  </a>
                ))}
              <label>
                Find an expedition
                <input
                  placeholder="Region or ocean"
                  value={term}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <h3>Mapping the unknown</h3>
              <p>
                Choose Origins to see where measured data contributed to the
                global grid. This layer says nothing about biological surveys.
              </p>
            </section>
          ) : selected && records && source ? (
            <section>
              <button type="button" className="link" onClick={reset}>
                <ArrowLeft />
                Back to guide
              </button>
              <div className="spread">
                <button
                  type="button"
                  disabled={!index}
                  onClick={() => step(index - 1)}
                >
                  Previous
                </button>
                <code>
                  {fmt(index + 1)} / {fmt(near.length)}
                </code>
                <button
                  type="button"
                  disabled={index === near.length - 1}
                  onClick={() => step(index + 1)}
                >
                  Next
                </button>
              </div>
              <h3>
                <em>{records.name}</em>
              </h3>
              <p>Source name · {selected.name}</p>
              <small>
                {area.provider} · {selected.id}
              </small>
              <dl>
                {Object.entries({
                  Date: selected.date || "Undated",
                  Depth: range([selected.lo, selected.hi], " m"),
                  Method: selected.method || "Unknown",
                  Accuracy: selected.accuracy || "Unknown",
                  Event: selected.event || "Unrecorded",
                  Position: `${selected.lat.toFixed(4)}, ${selected.lon.toFixed(4)}`,
                  Record: selected.original,
                }).map(([k, v]) => (
                  <div className="fact" key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {selected.flags.length > 0 && (
                <p>Flags · {selected.flags.join(", ")}</p>
              )}
              <a href={source.url}>
                {source.title} <ExternalLink />
              </a>
              <p>{source.credit}</p>
              <small>{source.license}</small>
              <button
                type="button"
                className="action"
                onClick={() => focus(records.id)}
              >
                Species profile <ChevronRight />
              </button>
            </section>
          ) : species ? (
            <section>
              <button type="button" className="link" onClick={() => focus(0)}>
                <ArrowLeft />
                All species
              </button>
              <div className="profile">
                <SymbolIcon t={species} />
                <b>{species.label}</b>
              </div>
              <h3>
                <em>{species.name}</em>
              </h3>
              <small>{species.authority}</small>
              <p>
                {species.clade} · {species.family}
              </p>
              {species.aliases.length > 0 && (
                <p>Also indexed as {species.aliases.join(" and ")}.</p>
              )}
              <div className="comparison">
                <b>{fmt(rows.length)} regional records</b>
                <small>
                  Years · {range(rows.map((r) => r.year))}
                  <br />
                  Reported depths ·{" "}
                  {range(
                    rows.flatMap((r) => [r.lo, r.hi]),
                    " m",
                  )}
                  <br />
                  {fmt(
                    rows.filter((r) => r.lo === null && r.hi === null).length,
                  )}{" "}
                  without depth
                </small>
              </div>
              <button
                type="button"
                className="action"
                onClick={() => {
                  inspect(rows);
                  step(0);
                }}
              >
                Browse records <ChevronRight />
              </button>
              {site === "lion" && [135209, 1245747].includes(species.id) && (
                <p>
                  <a href="/">Explore the separate SEANOE survey →</a>
                </p>
              )}
              <h3>Recorded together</h3>
              <p>
                {together.length
                  ? "Shared event IDs in the same dataset. Counts do not establish an ecological relationship."
                  : "No shared event IDs in this selection."}
              </p>
              {together.map((pair) => (
                <button
                  type="button"
                  className="record"
                  key={pair.id}
                  onClick={() => focus(pair.id)}
                >
                  {taxa.get(pair.id)?.name}
                  <code>{pair.count}</code>
                </button>
              ))}
              <details>
                <summary>Taxonomic source</summary>
                <p>{species.citation}</p>
                <a
                  href={`https://www.marinespecies.org/aphia.php?p=taxdetails&id=${species.id}`}
                >
                  WoRMS · {species.id} <ExternalLink />
                </a>
              </details>
            </section>
          ) : (
            <section>
              <div className="spread">
                <h2>Field guide</h2>
                <code>{visible.length} species</code>
              </div>
              <div className="input">
                <Search />
                <input
                  aria-label="Search species"
                  placeholder="Species, synonym or family"
                  value={term}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <div className="groups">
                {groups.map((g) => (
                  <button
                    type="button"
                    key={g}
                    aria-pressed={g === group}
                    onClick={() => filter(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <p>
                {fmt(rows.length)} selected {area.provider} records
              </p>
              {!visible.length && (
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    filter("All");
                    search("");
                  }}
                >
                  No matches · Reset filters
                </button>
              )}
              {visible.map((t) => (
                <button
                  type="button"
                  className="record"
                  key={t.id}
                  onClick={() => focus(t.id)}
                >
                  <SymbolIcon t={t} />
                  <span>
                    <em>{t.name}</em>
                    <small>{t.label}</small>
                  </span>
                  <code>{fmt(totals.get(t.id)?.length || 0)}</code>
                </button>
              ))}
            </section>
          )}
          <footer>
            SeaWatch · {area.provider}
            <button
              type="button"
              className="link"
              onClick={() => {
                reset();
                showCredits(true);
              }}
            >
              Data & methods
              <ChevronRight />
            </button>
          </footer>
        </aside>
        <section className="map">
          {layer === "Globe" ? (
            <Globe asset={meta.images.world} link={link} />
          ) : (
            <SeaMap
              site={site}
              meta={meta}
              layer={layer}
              rows={rows}
              taxa={taxa}
              selected={selected}
              link={link}
              pick={(group) => {
                reset();
                inspect(group);
                if (group.length) open(true);
              }}
            />
          )}
          <div className="modes glass">
            {modes.map((m) => (
              <button
                type="button"
                key={m}
                aria-pressed={m === layer}
                onClick={() => change(m)}
              >
                {m}
              </button>
            ))}
          </div>
          {layer !== "Globe" && (
            <div className="legend glass">
              {layer === "Habitat" ? (
                <details>
                  <summary>Predicted habitats · Key</summary>
                  <img
                    src={`/life/${meta.images.legend}`}
                    alt="MSFD benthic broad habitat types legend"
                  />
                </details>
              ) : layer === "Confidence" ? (
                <>
                  <b>Model confidence</b>
                  <div className="levels">
                    <span>Low</span>
                    <span>Moderate</span>
                    <span>High</span>
                  </div>
                </>
              ) : layer === "Origins" ? (
                "Black · measured inputs (TID 10–17 and 44). Other areas may be inferred or mixed."
              ) : region ? (
                <>
                  <b>{species?.name || "Observed marine life"}</b>
                  <div className="dots">
                    {Array.from(new Set(visible.map((t) => t.group))).map(
                      (g) => (
                        <span key={g}>
                          <i style={{ background: pigments[g] }} />
                          {g}
                        </span>
                      ),
                    )}
                    {visible.length > 1 && (
                      <span>
                        <i style={{ background: "white" }} />
                        Mixed
                      </span>
                    )}
                  </div>
                  Marker size shows records grouped on screen.
                </>
              ) : (
                "Two study regions · select a pin to explore"
              )}
            </div>
          )}
        </section>
        <button
          type="button"
          className="mobile filters glass"
          onClick={() => {
            showCredits(false);
            open(true);
          }}
        >
          {region ? `Field guide · ${visible.length}` : "Expeditions"}
        </button>
      </main>
    </div>
  );
}
export async function explore() {
  const data = await openSite(site);
  const target = params.get("taxon"),
    record = params.get("record");
  if (
    (target && !data.region?.taxa.some((t) => String(t.id) === target)) ||
    (record &&
      !data.region?.rows.some(
        (r) => r.id === record && (!target || String(r.taxon) === target),
      ))
  )
    return (
      <div className="loading">
        <h2>Record unavailable in this region</h2>
        <a href={`?explore=${site}&snapshot=${data.revision}`}>
          Open the field guide
        </a>
      </div>
    );

  return <Guide {...data} />;
}
