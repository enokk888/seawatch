import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  Share2,
  Ship,
  SlidersHorizontal,
  Table2,
  Waves,
  ArrowDownToLine,
  Globe2,
  Fish,
  X,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/400.css";
import {
  credits,
  load,
  statusLabels,
  type Row,
  type Status,
} from "../../../packages/contracts";
import { Depth } from "./Depth";
import { useCoverage } from "./useCoverage";
import {
  depthBands,
  matchesDepth,
  validView,
  safeCsv,
  summarize,
} from "../../../packages/science";
import { Atlas, colors, coords, home, type Camera, type Layer } from "./Atlas";
import "./style.css";

const params = new URLSearchParams(location.search);
const statuses = Object.keys(statusLabels) as Status[];
const fmt = (n: number) => n.toLocaleString("en-US");
function bounded(p: Camera) {
  const clamp = (n: number, a: number, b: number, f: number) =>
    Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : f;
  return {
    lat: clamp(p.lat, 42.2, 42.8, home.lat),
    lon: clamp(p.lon, 3, 4, home.lon),
    zoom: clamp(p.zoom, 0.55, 25, 1),
  };
}
function save(rows: Row[], revision: string, synthetic: boolean) {
  const header = [
    "row",
    "all_source_rows",
    "cruise",
    "dive",
    "date",
    "longitude",
    "latitude",
    "depth_m",
    "status",
    "MADREP_LOPH",
    "description",
    "credit",
    "revision",
  ];
  const content = [
    header,
    ...rows.map((r) => [
      r.id,
      r.members.join("|"),
      r.cruise,
      r.dive,
      r.date,
      r.lon,
      r.lat,
      r.depth,
      r.status,
      r.flags,
      r.description,
      synthetic ? "Synthetic fixture" : credits.survey,
      revision,
    ]),
  ]
    .map((line) => line.map(safeCsv).join(","))
    .join("\r\n");
  download(content, "seawatch-observations.csv", "text/csv");
}
function download(content: string, filename: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function App({ pack }: { pack: Awaited<ReturnType<typeof load>> }) {
  const cruises = useMemo(
    () => Array.from(new Set(pack.rows.map((r) => r.cruise))).sort(),
    [pack],
  );
  const [cruise, setCruise] = useState(
    cruises.find((c) => c === params.get("cruise")) || "",
  );
  const [year, setYear] = useState(params.get("year") || "");
  const [query, search] = useState(params.get("dive") || "");
  const [active, toggle] = useState(
    statuses.filter(
      (s) => !params.has("show") || params.get("show")?.split(",").includes(s),
    ),
  );
  const [camera, move] = useState(
    bounded({
      lon: Number(params.get("x") ?? home.lon),
      lat: Number(params.get("y") ?? home.lat),
      zoom: Number(params.get("z") ?? 1),
    }),
  );
  const [layer, change] = useState<Layer>(
    params.get("layer") === "Coverage"
      ? "Coverage"
      : params.get("layer") === "Origins"
        ? "Origins"
        : "Relief",
  );
  const [group, setGroup] = useState<Row[]>([]);
  const [id, choose] = useState(Number(params.get("id")));
  const [panel, show] = useState("Atlas"),
    [drawer, open] = useState(false),
    [page, paginate] = useState(0);
  const [grid, resolution] = useState(
    params.get("grid") === "1000" ? 1000 : 500,
  );
  const [cells, setCells] = useState<string[]>(
    params
      .getAll("cell")
      .filter((c) => /^\d+,\d+$/.test(c))
      .slice(0, 2),
  );
  const [copied, copy] = useState(false);
  const years = useMemo(
    () => Array.from(new Set(pack.rows.map((r) => r.date.slice(0, 4)))).sort(),
    [pack],
  );
  const [band, setBand] = useState(
    depthBands.find((b) => b.id === params.get("depth")) ?? depthBands[0],
  );
  const baseRows = useMemo(
    () =>
      pack.rows.filter(
        (r) =>
          (!cruise || r.cruise === cruise) &&
          (!year || r.date.startsWith(year)) &&
          r.dive.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [pack, cruise, year, query],
  );
  const filtered = useMemo(
    () => baseRows.filter((r) => matchesDepth(r.depth, band)),
    [baseRows, band],
  );
  const bandRows = useMemo(
    () => baseRows.filter((r) => active.includes(r.status)),
    [baseRows, active],
  );
  const rows = useMemo(
    () => filtered.filter((r) => active.includes(r.status)),
    [filtered, active],
  );
  const selected = rows.find((r) => r.id === id);
  const index = group.findIndex((r) => r.id === id);
  const summary = useMemo(() => summarize(rows), [rows]);
  const counts = useMemo(
    () => statuses.map((s) => filtered.filter((r) => r.status === s).length),
    [filtered],
  );
  const bins = useCoverage(rows, grid, layer === "Coverage");
  const comparisons = cells.map((c) => bins?.get(c) ?? summarize([]));
  useEffect(() => {
    paginate(0);
    setGroup([]);
  }, [rows]);
  useEffect(() => {
    const q = new URLSearchParams({
      release: pack.revision,
      x: camera.lon.toFixed(7),
      y: camera.lat.toFixed(7),
      z: String(camera.zoom),
      show: active.join(","),
      cruise,
      year,
      depth: band.id,
      dive: query,
      layer,
      grid: String(grid),
    });
    if (selected) q.set("id", String(selected.id));
    for (const c of cells) q.append("cell", c);
    history.replaceState(null, "", `?${q}`);
  }, [
    camera,
    pack,
    active,
    cruise,
    year,
    query,
    layer,
    grid,
    cells,
    selected,
    band,
  ]);
  function reset() {
    setCruise("");
    setYear("");
    setBand(depthBands[0]);
    search("");
    toggle(statuses);
    choose(0);
    setCells([]);
  }
  function select(r?: Row, neighbors: Row[] = []) {
    setGroup(neighbors);
    choose(r?.id || 0);
    if (r) {
      open(true);
      document.querySelector("aside")?.scrollTo(0, 0);
    }
  }
  function go(name: string) {
    show(name);
    open(name !== "Atlas");
    document.querySelector("aside")?.scrollTo(0, 0);
    if (name === "Atlas") choose(0);
  }
  const yearsLabel =
    years.length === 1 ? years[0] : `${years[0]} – ${years.at(-1)}`;
  return (
    <>
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <nav>
          <a href="?explore=world">
            <Globe2 />
            World
          </a>
          <a href="?explore=lion">
            <Fish />
            Life
          </a>
          <a href="?view=dive">
            <ArrowDownToLine />
            Dive
          </a>
          {["Atlas", "Observations", "Sources"].map((name, i) => (
            <button
              type="button"
              className={panel === name ? "current" : ""}
              key={name}
              onClick={() => go(name)}
            >
              {
                [<MapIcon key="a" />, <Table2 key="b" />, <BookOpen key="c" />][
                  i
                ]
              }
              {name}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="share"
          onClick={() => {
            document.querySelector("aside")?.scrollTo(0, 0);
            copy(false);
            show("Share");
            open(true);
          }}
        >
          <Share2 />
          Share
        </button>
      </header>
      <main>
        <aside className={drawer ? "open" : ""}>
          <button
            type="button"
            aria-label="Close panel"
            className="mobile close"
            onClick={() => open(false)}
          >
            <X />
          </button>
          <div className="eyebrow">
            <MapPin /> Gulf of Lion <span>/</span> Mediterranean
          </div>
          <h1>
            Lacaze-Duthiers
            <br />
            Canyon
          </h1>
          <div className="meta">
            <span>
              <CalendarDays />
              {yearsLabel}
            </span>
            <span>
              <Ship />
              {cruises.length} cruises
            </span>
          </div>
          {pack.synthetic && <p className="warning">Synthetic demo data</p>}
          {panel === "Atlas" &&
            (selected && layer !== "Coverage" ? (
              <section className="detail">
                <div className="spread">
                  <h2>Observation #{selected.id}</h2>
                  <button
                    type="button"
                    aria-label="Close observation"
                    onClick={() => choose(0)}
                  >
                    <X />
                  </button>
                </div>
                {index >= 0 && group.length > 1 && (
                  <div className="comparison">
                    <b aria-live="polite">
                      Nearby records · {index + 1} of {fmt(group.length)}
                    </b>
                    <div className="spread">
                      <button
                        type="button"
                        disabled={!index}
                        onClick={() => choose(group[index - 1].id)}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={index === group.length - 1}
                        onClick={() => choose(group[index + 1].id)}
                      >
                        Next
                      </button>
                    </div>
                    <button
                      type="button"
                      className="link"
                      onClick={() => save(group, pack.revision, pack.synthetic)}
                    >
                      Export nearby records
                    </button>
                  </div>
                )}
                <h3 style={{ color: colors[selected.status] }}>
                  {statusLabels[selected.status]}
                </h3>
                <p>{selected.description}</p>
                <dl>
                  {Object.entries({
                    Cruise: selected.cruise,
                    Dive: selected.dive,
                    Date: selected.date,
                    Vehicle: selected.method,
                    Depth:
                      selected.depth === null
                        ? "Unrecorded"
                        : `${selected.depth} m`,
                    MADREP: selected.flags[0],
                    LOPH: selected.flags[1],
                    "Raw data rows": selected.members.join(", "),
                  }).map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <code>{coords(selected)}</code>
                <p>
                  <a
                    href="https://doi.org/10.17882/105454"
                    target="_blank"
                    rel="noreferrer"
                  >
                    SEANOE dataset <ExternalLink />
                  </a>
                </p>
                <button
                  type="button"
                  className="action"
                  onClick={() =>
                    save([selected], pack.revision, pack.synthetic)
                  }
                >
                  <Download />
                  Export record
                </button>
              </section>
            ) : (
              <>
                {layer === "Coverage" && (
                  <section>
                    <div className="spread">
                      <h2>Compare cells</h2>
                      <select
                        aria-label="Cell size"
                        value={grid}
                        onChange={(e) => {
                          resolution(+e.target.value);
                          setCells([]);
                        }}
                      >
                        <option value="500">500 m</option>
                        <option value="1000">1 km</option>
                      </select>
                    </div>
                    <p>
                      Pick two grid cells. Counts reflect the current filters.
                      Select a cell again to clear it. Counts apply to sampled
                      points only.
                    </p>
                    {comparisons.map((c, i) => (
                      <div className="comparison" key={cells[i]}>
                        <b>
                          {i ? "B" : "A"} · {cells[i]}
                        </b>
                        <br />
                        {bins === null
                          ? "Unavailable"
                          : !bins
                            ? "Computing…"
                            : !c.records
                              ? "No matching records"
                              : c.records === c.review
                                ? "Review only"
                                : c.events +
                                  " dives · " +
                                  c.detected +
                                  " with detections"}
                        {bins && c.records > 0 && (
                          <small>
                            {fmt(c.records)} records · {c.review} in review
                            <br />
                            {fmt(c.missing)} without depth
                            {c.latest && (
                              <>
                                <br />
                                Latest accepted · {c.latest}
                              </>
                            )}
                          </small>
                        )}
                      </div>
                    ))}
                  </section>
                )}
                <section>
                  <div className="spread">
                    <h2>Survey filters</h2>
                    <button type="button" className="link" onClick={reset}>
                      <RotateCcw />
                      Reset
                    </button>
                  </div>
                  <label>
                    Research cruise
                    <select
                      value={cruise}
                      onChange={(e) => setCruise(e.target.value)}
                    >
                      <option value="">All cruises</option>
                      {cruises.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <div className="fields">
                    <label>
                      Year
                      <select
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                      >
                        <option value="">All years</option>
                        {years.map((y) => (
                          <option key={y}>{y}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Dive ID
                      <div className="input">
                        <Search />
                        <input
                          placeholder="Search"
                          value={query}
                          onChange={(e) => search(e.target.value)}
                        />
                      </div>
                    </label>
                  </div>
                  <Depth rows={bandRows} band={band} choose={setBand} />
                </section>
                <section>
                  <h2>Observation layers</h2>
                  {statuses.map((status, i) => (
                    <button
                      type="button"
                      key={status}
                      aria-pressed={active.includes(status)}
                      className="toggle"
                      onClick={() =>
                        toggle(
                          active.includes(status)
                            ? active.filter((s) => s !== status)
                            : [...active, status],
                        )
                      }
                    >
                      <i className={status} />
                      {statusLabels[status]}
                      <code>{fmt(counts[i])}</code>
                      <span className="switch" />
                    </button>
                  ))}
                </section>
                <section>
                  <div className="spread">
                    <h2>Survey summary</h2>
                    <ChartNoAxesColumn />
                  </div>
                  <div className="stats">
                    <div>
                      <strong>{fmt(rows.length)}</strong>Records
                    </div>
                    <div>
                      <strong>{summary.events}</strong>Accepted dives
                    </div>
                  </div>
                  <button
                    type="button"
                    className="action"
                    onClick={() => go("Observations")}
                  >
                    View observations
                    <ChevronRight />
                  </button>
                </section>
              </>
            ))}
          {panel === "Observations" && (
            <section>
              <div className="spread">
                <h2>{fmt(rows.length)} observations</h2>
                <button
                  type="button"
                  aria-label="Download CSV"
                  disabled={!rows.length}
                  onClick={() => save(rows, pack.revision, pack.synthetic)}
                >
                  <Download />
                </button>
              </div>
              <p>
                {fmt(summary.raw)} original rows · {fmt(summary.missing)}{" "}
                records lack depth
              </p>
              <button
                type="button"
                className="link"
                onClick={() => go("Atlas")}
              >
                <SlidersHorizontal />
                Adjust filters
              </button>
              {rows.slice(page * 8, page * 8 + 8).map((r) => (
                <button
                  type="button"
                  className="record"
                  key={r.id}
                  onClick={() => {
                    select(r);
                    show("Atlas");
                    change("Relief");
                    move({ lon: r.lon, lat: r.lat, zoom: 3 });
                  }}
                >
                  <i className={r.status} />
                  <span>
                    {r.dive} · #{r.id}
                    <small>
                      {r.date} · {statusLabels[r.status]}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
              <div className="spread">
                <button
                  type="button"
                  disabled={!page}
                  onClick={() => paginate(page - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={(page + 1) * 8 >= rows.length}
                  onClick={() => paginate(page + 1)}
                >
                  Next
                </button>
              </div>
            </section>
          )}
          {panel === "Sources" && (
            <section>
              <h2>Data & methods</h2>
              <h3>Cold-water corals</h3>
              <a
                href="https://doi.org/10.17882/105454"
                target="_blank"
                rel="noreferrer"
              >
                Fabri, Lartaud & Michez (2025) <ExternalLink />
              </a>
              <p>
                SEANOE v1 ·{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/">
                  CC BY 4.0
                </a>
                . Exact repeats grouped. Nearby points of the same class share
                symbols. Selecting a location lists records within 12 screen
                pixels of their symbols, so zoom changes the group. A positive
                flag for either coral target counts as a detection. A reported
                absence applies only to the sampled point. Other zero flags need
                review.
              </p>
              <p>
                Every reported absence lacks depth. Depth-based detection rates
                would be misleading. Dives count unique cruise and dive pairs
                with accepted evidence.
              </p>
              <p>
                The{" "}
                <a href="https://doi.org/10.12681/mms.40914">
                  published methods
                </a>{" "}
                describe non-detections in video intervals with visible seabed.
                The archive and the study use different dive selections. This
                atlas counts the downloadable file.
              </p>
              {pack.qc && (
                <div className="comparison">
                  <b>Source reconciliation</b>
                  <small>
                    {fmt(pack.qc.raw)} source rows · {fmt(pack.qc.repeats)}{" "}
                    repeats
                    <br />
                    {fmt(pack.qc.representatives)} records ·{" "}
                    {fmt(pack.qc.review)} in review
                  </small>
                </div>
              )}
              <h3>Seafloor</h3>
              <a href={credits.terrain.split(" · ")[1]}>
                GEBCO Compilation Group (2026) <ExternalLink />
              </a>
              <p>
                GEBCO_2026 Grid and TID, cropped and shaded. Readouts use native
                cells at 15 arc seconds. Origins identifies measurement methods.
                The display is interpolated. Grid depths are separate from
                observed depths.
              </p>
              <p>
                For research and exploration only. Unsuitable for navigation.
              </p>
              <code>Snapshot {pack.revision.slice(0, 12)}</code>
            </section>
          )}
          {panel === "Share" && (
            <section>
              <h2>Share this view</h2>
              <p>
                The link preserves this data release, filters, layer and map
                position.
              </p>
              <input
                aria-label="View URL"
                readOnly
                value={location.href}
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                className="action"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    copy(true);
                  } catch {
                    document.querySelector("input")?.select();
                  }
                }}
              >
                <Copy />
                {copied ? "Copied" : "Copy link"}
              </button>
              <button
                type="button"
                className="action"
                disabled={!rows.length}
                onClick={() => save(rows, pack.revision, pack.synthetic)}
              >
                <Download />
                Export filtered CSV
              </button>
              <button
                type="button"
                className="action"
                onClick={() =>
                  download(
                    JSON.stringify(
                      {
                        revision: pack.revision,
                        version: pack.version,
                        synthetic: pack.synthetic,
                        sources:
                          pack.version === 2
                            ? pack.sources
                            : pack.synthetic
                              ? []
                              : credits,
                        releaseQuality: pack.qc,
                        selection: summary,
                        filters: {
                          year,
                          cruise,
                          dive: query,
                          statuses: active,
                          depth: band.id,
                        },
                        view: location.search,
                        scope:
                          "All records matching filters across the region, independent of viewport",
                      },
                      null,
                      2,
                    ),
                    "seawatch-citations.json",
                    "application/json",
                  )
                }
              >
                <BookOpen />
                Export citations & filters
              </button>
            </section>
          )}
          <footer>
            SEANOE · GEBCO{" "}
            <button
              type="button"
              className="link"
              onClick={() => go("Sources")}
            >
              Data & methods <ChevronRight />
            </button>
          </footer>
        </aside>
        <Atlas
          pack={pack}
          bins={bins}
          camera={camera}
          move={(p) => move(bounded(p))}
          layer={layer}
          change={(l) => {
            change(l);
            show("Atlas");
            choose(0);
          }}
          rows={rows}
          selected={selected}
          select={(r) => {
            show("Atlas");
            select(r[0], r);
          }}
          grid={grid}
          cells={cells}
          compare={(k) => {
            setCells(
              cells.includes(k)
                ? cells.filter((c) => c !== k)
                : [...cells.slice(-1), k],
            );
            open(true);
          }}
        />
        <button
          type="button"
          className="mobile filters glass"
          onClick={() => {
            show("Atlas");
            open(true);
          }}
        >
          <SlidersHorizontal />
          {pack.synthetic ? "Synthetic demo · " : ""}
          {layer === "Coverage" ? "Compare cells" : "Filters"} ·{" "}
          {fmt(rows.length)}
        </button>
      </main>
    </>
  );
}
const container = document.getElementById("root");
if (!container) throw Error("Missing root");
const root = createRoot(container);
root.render(
  <div className="loading">
    <Waves />
    {params.has("explore") ? "Loading the atlas…" : "Loading the canyon…"}
  </div>,
);
if (params.get("view") === "dive") {
  Promise.all([load(), import("./dive/Dive")])
    .then(([pack, m]) => m.dive(pack))
    .then((view) => root.render(view))
    .catch(() =>
      root.render(
        <div className="loading">
          <Waves />
          <h2>Dive unavailable</h2>
          <p>
            Check the canyon and water releases. Run pnpm data:pilot and pnpm
            data:dive locally.
          </p>
          <a href="/">Return to canyon</a>
        </div>,
      ),
    );
} else if (params.has("explore")) {
  import("./life/Explore")
    .then((m) => m.explore())
    .then((view) => root.render(view))
    .catch(() =>
      root.render(
        <div className="loading">
          <Waves />
          <h2>Expedition unavailable</h2>
          <p>
            Check your connection or run <code>pnpm data:life</code> locally.
          </p>
          <a href="/">Return to the canyon</a>
        </div>,
      ),
    );
} else
  load()
    .then((pack) =>
      root.render(
        validView(params, pack) ? (
          <App pack={pack} />
        ) : (
          <div className="loading">
            <h2>Invalid map link</h2>
            <p>A filter, location or record in this link is unavailable.</p>
            <a href={`?release=${pack.revision}`}>Reset this snapshot</a>
          </div>
        ),
      ),
    )
    .catch(() =>
      root.render(
        <div className="loading">
          <Waves />
          <h2>Release unavailable</h2>
          <p>
            Check your connection or run <code>pnpm data:pilot</code> locally.
          </p>
          <a href="/">Load latest release</a>
        </div>,
      ),
    );
