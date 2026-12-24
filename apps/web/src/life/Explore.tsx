import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  History,
  AudioLines,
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
import { HabitatKey, Retry } from "./Recovery";
import { openSite } from "./load";
import { SeaMap, type Layer } from "./Map";
import { Finder, Reading, Terrain, readScene, useWorld } from "./World";
import {
  coordinate,
  wrap,
  type Position,
} from "../../../../packages/science/world";
import { Globe } from "./Globe";
import "./life.css";
import { TimeMachine } from "./TimeMachine";
import {
  calendar,
  historySeries,
  through,
} from "../../../../packages/science/history";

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

function Guide({
  meta,
  region,
  revision,
  axis,
}: Data & { axis: ReturnType<typeof calendar> }) {
  const modes: (Layer | "Globe" | "Terrain")[] =
    site === "world"
      ? meta.world
        ? ["Globe", "Relief", "Origins", "Terrain"]
        : ["Globe", "Relief", "Origins"]
      : site === "lion"
        ? ["Relief", "Habitat", "Confidence"]
        : ["Relief"];
  const [layer, change] = useState(
    modes.find((x) => x === params.get("layer")) ?? modes[0],
  );
  const { pack, message, retry } = useWorld(meta, site === "world");
  const [center, point] = useState<Position>(
    () => coordinate(params.get("at") || "") ?? { lat: 28, lon: -42 },
  );
  const [scene, setScene] = useState(() => readScene(params));
  const [placeId, identify] = useState(Number(params.get("feature")));
  const named = pack?.places.find(
    (p) =>
      p.id === placeId &&
      Math.abs(p.lat - center.lat) < 1e-6 &&
      Math.abs(wrap(p.lon - center.lon)) < 1e-6,
  );
  function locate(p: Position & { id?: number }) {
    point({ lon: p.lon, lat: p.lat });
    identify(p.id ?? 0);
    change("Terrain");
    open(false);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLCanvasElement>(".terrainScene canvas")
        ?.focus({ preventScroll: true }),
    );
  }
  const [term, search] = useState(params.get("q") || "");
  const [group, filter] = useState(params.get("group") || "All");
  const [id, choose] = useState(Number(params.get("taxon")));
  const [keyOpen, setKeyOpen] = useState(false);
  const [drawer, open] = useState(false);
  const [small, resize] = useState(
    () => matchMedia("(max-width:740px)").matches,
  );
  const returnTo = useRef<HTMLElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const covered = small && drawer;
  useEffect(() => {
    const media = matchMedia("(max-width:740px)");
    const update = () => resize(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function reveal() {
    if (!drawer && small && document.activeElement instanceof HTMLElement)
      returnTo.current = document.activeElement;
    open(true);
  }
  useEffect(() => {
    if (!covered) return;
    closeButton.current?.focus({ preventScroll: true });
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === "Escape") open(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      const target = returnTo.current;
      returnTo.current = null;
      if (
        closeButton.current?.offsetWidth ||
        !matchMedia("(max-width:740px)").matches
      )
        return;
      if (target?.isConnected && target.offsetWidth)
        target.focus({ preventScroll: true });
      else document.querySelector<HTMLElement>(".life .filters")?.focus();
    };
  }, [covered]);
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

  const [year, setYear] = useState<number | null>(() =>
    params.has("through") ? Number(params.get("through")) : null,
  );
  const [playing, play] = useState(false);
  const seek = useCallback((value: number | null) => {
    inspect([]);
    step(0);
    setYear(value);
    if (value === null)
      requestAnimationFrame(() =>
        document.querySelector<HTMLButtonElement>(".timeLaunch")?.focus(),
      );
  }, []);
  const regional = useMemo(
    () => region?.rows.filter((r) => through(r, year)) ?? [],
    [region, year],
  );
  const totals = useMemo(() => {
    const m = new Map<number, Occurrence[]>();
    for (const r of regional) {
      if (!m.has(r.taxon)) m.set(r.taxon, []);
      m.get(r.taxon)?.push(r);
    }
    return m;
  }, [regional]);
  const groups = ["All", ...new Set(region?.taxa.map((t) => t.group))];
  const matching = useMemo(
    () =>
      Array.from(taxa.values()).filter((t) =>
        species
          ? t === species
          : (group === "All" || group === t.group) && match(t, term),
      ),
    [taxa, term, group, species],
  );
  const visible = useMemo(
    () =>
      [...matching].sort(
        (a, b) =>
          (totals.get(b.id)?.length || 0) - (totals.get(a.id)?.length || 0),
      ),
    [matching, totals],
  );
  const active = year !== null;
  const rows = useMemo(
    () => visible.flatMap((t) => totals.get(t.id) ?? []),
    [visible, totals],
  );
  const series = useMemo(() => {
    if (!region || !active) return null;
    const ids = new Set(matching.map((t) => t.id));
    return historySeries(
      axis,
      region.rows.filter((r) => ids.has(r.taxon)),
    );
  }, [axis, region, matching, active]);
  const together = useMemo(
    () => (species && region ? cooccurring(regional, species.id) : []),
    [species, region, regional],
  );
  const records = selected ? taxa.get(selected.taxon) : null;
  const source = selected && region?.sources[selected.source];
  function link(key: Site) {
    return `?explore=${key}&snapshot=${revision}`;
  }
  function reset() {
    play(false);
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
    reveal();
  }
  useEffect(() => {
    const q = new URLSearchParams({ explore: site, snapshot: revision, layer });
    if (species) q.set("taxon", String(species.id));
    else if (region) {
      q.set("q", term);
      q.set("group", group);
    }
    if (!region) {
      q.set(
        "at",
        `${Number(center.lat.toFixed(6))},${Number(center.lon.toFixed(6))}`,
      );
      if (placeId) q.set("feature", String(placeId));
      if (layer === "Terrain") {
        q.set("az", String(scene.angle));
        q.set("tilt", String(scene.tilt));
        q.set("ex", String(scene.scale));
        q.set("span", String(scene.radius));
        q.set("flat", scene.flat ? "1" : "0");
        q.set("lines", scene.lines ? "1" : "0");
      }
    }
    if (year !== null) q.set("through", String(year));
    if (selected) q.set("record", selected.id);
    document.title = `SeaWatch · ${species?.name ?? area.title}`;
    history.replaceState(null, "", `?${q}`);
    copy("");
  }, [
    species,
    region,
    term,
    group,
    revision,
    layer,
    selected,
    year,
    center,
    scene,
    placeId,
  ]);
  return (
    <div className={region ? "life" : "life worldAtlas"}>
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <nav>
          <a href="?view=atlas">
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
              reveal();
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
        <aside onFocus={() => play(false)} className={drawer ? "open" : ""}>
          <button
            type="button"
            ref={closeButton}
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
          {year !== null && (
            <p className="timeScope">
              Observations through {year} · {fmt(rows.length)} records
            </p>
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
              {!region && meta.world && (
                <>
                  <a href="https://www.gebco.net/data-products/undersea-feature-names">
                    IHO-IOC GEBCO Gazetteer of Undersea Feature Names,
                    www.gebco.net <ExternalLink />
                  </a>
                  <p>
                    Feature locations use a representative vertex. A marker can
                    be far from the deepest point.
                  </p>
                  <a href="https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa">
                    GEBCO_2026 Grid and source types <ExternalLink />
                  </a>
                  <p>
                    Terrain samples every 60th grid cell along both axes. Signed
                    elevation in metres includes land and ice surface. The
                    closest sample can miss small features. Contours interpolate
                    this coarse mesh at 1,000 m intervals below sea level. The
                    flat and tilted views use a local azimuthal equidistant
                    projection.
                  </p>
                </>
              )}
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
              {pack ? (
                <>
                  <Finder places={pack.places} select={locate} />
                  {layer === "Globe" && (
                    <Reading grid={pack.grid} target={center} />
                  )}
                </>
              ) : (
                <>
                  <p>{message}</p>
                  {retry && <Retry action={retry} name="world data" />}
                </>
              )}
              <a className="expedition" href="?view=sound">
                <AudioLines />
                <span>
                  <b>Ocean sound map</b>
                  <small>Pacific hydrophones · ONC</small>
                </span>
                <ChevronRight />
              </a>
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
                disabled={!rows.length}
                onClick={() => {
                  play(false);
                  inspect(rows);
                  step(0);
                }}
              >
                Browse records <ChevronRight />
              </button>
              {site === "lion" && [135209, 1245747].includes(species.id) && (
                <p>
                  <a href="?view=atlas">Explore the separate SEANOE survey →</a>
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
        <div className="lifeStage" inert={covered}>
          <section className="map">
            {!region && meta.synthetic && (
              <span className="worldDemo">Synthetic demo</span>
            )}
            {region && year === null && (
              <button
                className="glass timeLaunch"
                type="button"
                disabled={!Number.isFinite(axis.first)}
                onClick={() => {
                  const dates = rows.flatMap((r) =>
                    r.year === null ? [] : [r.year],
                  );
                  seek(
                    selected?.year ??
                      (dates.length ? Math.min(...dates) : axis.first),
                  );
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLInputElement>(".timePlot input")
                      ?.focus({ preventScroll: true }),
                  );
                }}
              >
                <History />
                {Number.isFinite(axis.first)
                  ? "Time machine"
                  : "No dated records"}
              </button>
            )}
            {layer === "Terrain" ? (
              pack ? (
                <Terrain
                  locate={locate}
                  grid={pack.grid}
                  target={named ?? center}
                  view={scene}
                  update={setScene}
                />
              ) : (
                <p className="terrainError" role="status">
                  {message}
                  {retry && <Retry action={retry} name="terrain" />}
                </p>
              )
            ) : layer === "Globe" ? (
              <Globe
                asset={meta.images.world}
                link={link}
                center={center}
                onMove={(p) => {
                  identify(0);
                  point(p);
                }}
                locate={pack ? locate : undefined}
              />
            ) : (
              <SeaMap
                site={site}
                locate={pack ? locate : undefined}
                target={pack ? center : undefined}
                meta={meta}
                layer={layer}
                year={year}
                rows={rows}
                taxa={taxa}
                selected={selected}
                link={link}
                pick={(group) => {
                  reset();
                  inspect(group);
                  if (group.length) reveal();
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
            {layer !== "Globe" && layer !== "Terrain" && (
              <div className="legend glass">
                {year !== null && layer === "Relief" && (
                  <button
                    className="keyToggle"
                    type="button"
                    aria-expanded={keyOpen}
                    onClick={() => setKeyOpen(!keyOpen)}
                  >
                    Map key {keyOpen ? "−" : "+"}
                  </button>
                )}
                <div className={keyOpen ? "keyOpen" : "keyBody"}>
                  {layer === "Habitat" ? (
                    <HabitatKey file={meta.images.legend} />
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
                    "Black includes direct measurements (TID 10–17) and grids combining measured and derived depths (44)."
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
                      {year !== null && (
                        <div className="yearRing">
                          Gold ring · {year} records
                        </div>
                      )}
                    </>
                  ) : pack ? (
                    "Select the map for local terrain or a pin for regional life."
                  ) : (
                    "Two study regions · select a pin to explore"
                  )}
                </div>
              </div>
            )}
          </section>
          {series && year !== null && (
            <TimeMachine
              browse={() => {
                reset();
                inspect(rows.filter((r) => r.year === year));
                reveal();
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLButtonElement>(".life aside .link")
                    ?.focus(),
                );
              }}
              series={series}
              year={year}
              playing={playing}
              play={play}
              seek={seek}
            />
          )}
        </div>
        <button
          type="button"
          className="mobile filters glass"
          hidden={covered}
          onClick={() => {
            play(false);
            showCredits(false);
            reveal();
          }}
        >
          {region
            ? `Field guide · ${visible.length}`
            : meta.world
              ? "Places & Expeditions"
              : "Expeditions"}
        </button>
      </main>
    </div>
  );
}
export async function explore() {
  const data = await openSite(site);
  if (
    site === "world" &&
    params.has("at") &&
    !coordinate(params.get("at") || "")
  ) {
    return (
      <div className="loading">
        <h2>Invalid world coordinates</h2>
        <a href={`?explore=world&snapshot=${data.revision}`}>
          Return to the globe
        </a>
      </div>
    );
  }
  const year = params.has("through") ? Number(params.get("through")) : null;
  const axis = calendar(data.region?.rows ?? []);
  if (
    year !== null &&
    (!Number.isInteger(year) || year < axis.first || year > axis.last)
  ) {
    return (
      <div className="loading">
        <h2>Observation year unavailable</h2>
        <a href={`?explore=${site}&snapshot=${data.revision}`}>
          Open the field guide
        </a>
      </div>
    );
  }
  const group = params.get("group") || "All";
  const term = params.get("q") || "";
  const target = params.get("taxon"),
    record = params.get("record");
  if (
    (group !== "All" && !data.region?.taxa.some((t) => t.group === group)) ||
    (target && !data.region?.taxa.some((t) => String(t.id) === target)) ||
    (record &&
      !data.region?.rows.some(
        (r) =>
          through(r, year) &&
          r.id === record &&
          (target
            ? String(r.taxon) === target
            : data.region?.taxa.some(
                (t) =>
                  t.id === r.taxon &&
                  (group === "All" || group === t.group) &&
                  match(t, term),
              )),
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

  return <Guide {...data} axis={axis} />;
}
