import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  BookOpen,
  AudioLines,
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
  Radar,
  X,
} from "lucide-react";
import {
  credits,
  type load,
  statusLabels,
  type Row,
  type Status,
} from "../../../packages/contracts";
import { Frontiers, useFrontiers } from "./Frontiers";
import type { Metric } from "../../../packages/science/frontier";
import { Depth } from "./Depth";
import { useCoverage } from "./useCoverage";
import {
  studyCell,
  utm,
  descriptions,
  lookup,
  depthBands,
  matchesDepth,
  validView,
  visibleArea,
  safeCsv,
  summarize,
} from "../../../packages/science";
import { Atlas, colors, coords, home, type Camera, type Layer } from "./Atlas";
import { Launch } from "./notebook/Launch";
import { capture } from "./notebook/capture";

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
    [drawer, open] = useState(params.has("id") || params.has("frontier")),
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
  const [ranking, rank] = useState<Metric | null>(
    params.get("frontier") as Metric | null,
  );
  const [picked, scope] = useState(params.has("scope"));
  const [candidate, pick] = useState(params.get("candidate"));
  const metric = layer === "Coverage" ? ranking : null;
  const front = useFrontiers(
    pack,
    rows,
    bins,
    grid,
    metric,
    picked ? cells : undefined,
    candidate,
  );
  const current = front.item?.key;
  function centered(key: string) {
    const [i, j] = key.split(",").map(Number);
    const [lon, lat] = utm.inverse([(i + 0.5) * grid, (j + 0.5) * grid]);
    return { lon, lat, zoom: grid === 500 ? 3 : 1.6 };
  }
  function locate(key: string) {
    pick(key);
    move(centered(key));
    if (small) dismiss();
  }
  const narrowed = rows.length !== pack.rows.length;
  const unfiltered = useCoverage(
    pack.rows,
    grid,
    narrowed && layer === "Coverage" && !metric && cells.length > 0,
  );
  const reference = narrowed ? unfiltered : bins;
  // Only suggest a blank neighbour when we have the full, unfiltered grid.
  const example = useMemo(() => {
    if (!bins || narrowed || cells.length || metric) return;
    for (const [key, stats] of bins) {
      if (!stats.detected || !studyCell(pack, key, grid)) continue;
      const [x, y] = key.split(",").map(Number);
      for (const neighbour of [
        `${x + 1},${y}`,
        `${x - 1},${y}`,
        `${x},${y + 1}`,
        `${x},${y - 1}`,
      ]) {
        if (!bins.has(neighbour) && studyCell(pack, neighbour, grid))
          return [key, neighbour];
      }
    }
  }, [bins, narrowed, cells, metric, pack, grid]);
  const comparisons = cells.map((key) => {
    const point = lookup(pack, centered(key));
    const stats = bins?.get(key) ?? summarize([]);
    const total = reference?.get(key)?.records ?? 0;
    const excluded = total - stats.records;
    return {
      ...stats,
      point,
      context:
        reference === null
          ? "Unfiltered total unavailable"
          : !reference
            ? "Checking filters…"
            : !total
              ? "No records in this release for this cell"
              : excluded > 0
                ? `${fmt(excluded)} of ${fmt(total)} hidden by filters`
                : "All records in this cell shown",
    };
  });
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
    if (metric) {
      q.set("frontier", metric);
      if (picked) q.set("scope", "picked");
      if (current) q.set("candidate", current);
    }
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
    metric,
    picked,
    current,
    band,
  ]);
  const [small, resize] = useState(
    () => matchMedia("(max-width:740px)").matches,
  );
  const panelRef = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [lookupError, reportLookup] = useState("");
  const fromList = useRef<number | null>(null);
  const overlay = small && drawer;
  useEffect(() => {
    const media = matchMedia("(max-width:740px)");
    const update = () => resize(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function focusPanel(selector = "h2") {
    const origin = document.activeElement;
    requestAnimationFrame(() => {
      // Default heading focus yields to a newly focused control. Explicit
      // record restoration on Escape still wins over a pending heading.
      const current = document.activeElement;
      if (
        selector === "h2" &&
        current &&
        current !== document.body &&
        current !== origin
      )
        return;
      const aside = panelRef.current;
      const target = aside?.querySelector<HTMLElement>(selector);
      if (!target || !aside) return;
      if (target.tagName === "H2") target.tabIndex = -1;
      target.focus({ preventScroll: true });
      if (selector === "h2") aside.scrollTop = 0;
      else target.scrollIntoView({ block: "nearest" });
    });
  }
  function reveal() {
    if (
      !panelRef.current?.contains(document.activeElement) &&
      document.activeElement instanceof HTMLElement
    )
      returnTo.current = document.activeElement;
    open(true);
    focusPanel();
  }
  function dismiss() {
    open(false);
    fromList.current = null;
    show("Atlas");
    choose(0);
    requestAnimationFrame(() => {
      const target = returnTo.current;
      if (target?.isConnected && target.offsetWidth) target.focus();
      else document.querySelector("canvas")?.focus();
    });
  }
  const fromFrontier = useRef<number | null>(null);
  function closeRecord() {
    choose(0);
    if (fromFrontier.current === id && ranking) {
      change("Coverage");
      focusPanel();
    } else if (fromList.current !== null) {
      show("Observations");
      focusPanel(`#record-${fromList.current}`);
    } else if (overlay) dismiss();
    else if (returnTo.current?.tagName === "CANVAS") returnTo.current.focus();
    else focusPanel();
    fromFrontier.current = null;
    fromList.current = null;
  }
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || document.querySelector("dialog[open]"))
        return;
      if (panel === "Atlas" && selected && layer !== "Coverage") closeRecord();
      else if (overlay || panel !== "Atlas") dismiss();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  });
  function snapshot(center?: Camera) {
    const view = center ?? camera;
    const canvas = document.querySelector(".map canvas");
    return capture(
      pack,
      {
        x: view.lon,
        y: view.lat,
        z: view.zoom,
        layer,
        cruise,
        year,
        dive: query,
        depth: band.id,
        show: active,
        grid: grid === 1000 ? 1000 : 500,
        cells,
        ...(metric
          ? {
              frontier: metric,
              ...(current ? { candidate: current } : {}),
              ...(picked ? { scope: "picked" as const } : {}),
            }
          : {}),
      },
      rows,
      selected ? `Observation #${selected.id}` : `${layer} · ${coords(view)}`,
      selected,
      canvas
        ? visibleArea(view, canvas.clientWidth, canvas.clientHeight, rows)
        : null,
    );
  }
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
      reveal();
    }
  }
  function inspectRecord(i: number) {
    const row = rows[i];
    reportLookup("");
    paginate(Math.floor(i / 8));
    fromList.current = row.id;
    select(row);
    show("Atlas");
    change("Relief");
    move({ lon: row.lon, lat: row.lat, zoom: 3 });
  }
  function go(name: string) {
    reportLookup("");
    show(name);
    fromList.current = null;
    if (name === "Atlas" && small) open(false);
    else reveal();
    document.querySelector("aside")?.scrollTo(0, 0);
    if (name === "Atlas") choose(0);
  }
  function openCoverage(mode: Metric | null) {
    rank(mode);
    change("Coverage");
    show("Atlas");
    choose(0);
    reveal();
  }
  const yearsLabel =
    years.length === 1 ? years[0] : `${years[0]} – ${years.at(-1)}`;
  return (
    <>
      <header className="pilot">
        <a className="brand" href={`?view=journey&release=${pack.revision}`}>
          <Waves />
          SeaWatch
        </a>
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
              aria-current={panel === name ? "page" : undefined}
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
        <Launch capture={snapshot} />
        <button
          type="button"
          className="share"
          onClick={() => {
            document.querySelector("aside")?.scrollTo(0, 0);
            copy(false);
            show("Share");
            reveal();
          }}
        >
          <Share2 />
          Share
        </button>
      </header>
      <main className="pilot">
        {small && !drawer && <h1 className="sr">Lacaze-Duthiers Canyon</h1>}
        <aside
          ref={panelRef}
          aria-label="Canyon research"
          className={drawer ? "open" : ""}
        >
          <button
            type="button"
            aria-label="Close panel"
            className="mobile close"
            onClick={dismiss}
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
          {panel === "Atlas" && !selected && !metric && (
            <button
              className="logLink"
              type="button"
              onClick={() => openCoverage("oldest")}
            >
              <Radar />
              Frontier Finder
              <ChevronRight />
            </button>
          )}
          {panel === "Atlas" &&
            !metric &&
            !selected &&
            cruises.includes("CALADU_2021") && (
              <a
                className="logLink"
                href={`?view=expedition&release=${pack.revision}`}
              >
                <BookOpen />
                CALADU expedition log
                <ChevronRight />
              </a>
            )}
          {panel === "Atlas" && !metric && !selected && (
            <a className="logLink" href="?view=sound">
              <AudioLines />
              Ocean sound map
              <ChevronRight />
            </a>
          )}
          {pack.latest !== pack.revision && (
            <p className="warning" role="status">
              {pack.latest
                ? "Viewing a pinned snapshot that differs from the current release."
                : "Latest release unavailable. Showing the verified linked snapshot."}{" "}
              <a href="?view=atlas">Open latest</a>
            </p>
          )}
          {panel === "Atlas" &&
            (selected && layer !== "Coverage" ? (
              <section className="detail">
                <div className="spread">
                  <h2 aria-live="polite">Observation #{selected.id}</h2>
                  <button
                    type="button"
                    aria-label="Close observation"
                    onClick={closeRecord}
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
                {fromList.current !== null && (
                  <button type="button" className="link" onClick={closeRecord}>
                    Back to observations
                  </button>
                )}
                {selected.members.length > 1 && (
                  <p className="rowExplanation">
                    Original rows {selected.members.join(", ")} are identical.
                    We count them once as observation #{selected.id}.
                  </p>
                )}
                <p>{selected.description}</p>
                {selected.status === "absence" && (
                  <p>
                    Neither target coral was reported at this sampled point.
                    This does not establish absence elsewhere.
                  </p>
                )}
                {selected.status === "review" && (
                  <p>
                    The flags alone do not establish a detection or a reported
                    absence.
                  </p>
                )}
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
                <p>
                  MADREP and LOPH are the two coral flags. A 1 means the survey
                  recorded that coral. A 0 alone cannot prove absence.
                </p>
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
                      <h2>{metric ? "Frontier Finder" : "Compare cells"}</h2>
                      <select
                        aria-label="Cell size"
                        value={grid}
                        onChange={(e) => {
                          resolution(+e.target.value);
                          pick(null);
                          setCells([]);
                        }}
                      >
                        <option value="500">500 m</option>
                        <option value="1000">1 km</option>
                      </select>
                    </div>
                    {metric ? (
                      <>
                        <button
                          className="link"
                          type="button"
                          onClick={() => {
                            rank(null);
                            focusPanel();
                          }}
                        >
                          Back to cell comparison
                        </button>
                        <Frontiers
                          data={front}
                          metric={metric}
                          grid={grid}
                          picked={picked}
                          setMetric={(m) => {
                            rank(m);
                            pick(null);
                          }}
                          setScope={(v) => {
                            scope(v);
                            pick(null);
                          }}
                          focus={locate}
                          inspect={(r) => {
                            fromFrontier.current = r.id;
                            fromList.current = null;
                            select(r);
                            change("Relief");
                            move({ lon: r.lon, lat: r.lat, zoom: 3 });
                          }}
                          snapshot={() =>
                            snapshot(current ? centered(current) : undefined)
                          }
                        />
                      </>
                    ) : (
                      <>
                        <p>
                          Pick two squares on the map, or focus the map and use
                          the arrow keys and Enter. Select a square again to
                          clear it. An empty square means no matching records.
                          Coral could still live there.
                        </p>
                        {example && (
                          <button
                            className="link"
                            type="button"
                            onClick={() => {
                              setCells(example);
                              move(centered(example[0]));
                              focusPanel();
                            }}
                          >
                            Try a surveyed square beside an empty one{" "}
                            <ChevronRight />
                          </button>
                        )}
                        {cells.length > 0 && (
                          <button
                            className="link"
                            type="button"
                            onClick={() => {
                              setCells([]);
                              focusPanel();
                            }}
                          >
                            Clear comparison
                          </button>
                        )}
                        <div aria-live="polite" aria-atomic="true">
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
                                        (c.events === 1
                                          ? " dive · "
                                          : " dives · ") +
                                        c.detected +
                                        " with detections"}
                              {bins && c.records > 0 && (
                                <small>
                                  {fmt(c.records)}{" "}
                                  {c.records === 1 ? "record" : "records"} ·{" "}
                                  {c.review} in review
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
                              {bins && <small>{c.context}</small>}
                              {c.point && (
                                <small>
                                  Seabed at centre · TID {c.point.tid}
                                  <br />
                                  {descriptions[c.point.tid] ??
                                    "Unknown source type"}
                                </small>
                              )}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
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
                  <div className="stats" aria-live="polite" aria-atomic="true">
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
                onClick={() => {
                  show("Atlas");
                  choose(0);
                  reveal();
                }}
              >
                <SlidersHorizontal />
                Adjust filters
              </button>
              <form
                className="findRow"
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Number(
                    new FormData(e.currentTarget).get("sourceRow"),
                  );
                  const i = rows.findIndex((r) => r.members.includes(n));
                  if (i >= 0) inspectRecord(i);
                  else
                    reportLookup(
                      pack.rows.some((r) => r.members.includes(n))
                        ? "This row is outside the current filters."
                        : "No such row in this snapshot.",
                    );
                }}
              >
                <label>
                  Original row number
                  <input
                    name="sourceRow"
                    type="number"
                    min={1}
                    required
                    onChange={() => reportLookup("")}
                  />
                </label>
                <button type="submit">Find row</button>
              </form>
              {lookupError && (
                <p role="alert" className="warning">
                  {lookupError}
                </p>
              )}
              <p role="status">
                {rows.length
                  ? `Showing ${fmt(page * 8 + 1)}–${fmt(Math.min(rows.length, page * 8 + 8))} of ${fmt(rows.length)}`
                  : "No records match these filters."}
              </p>
              <ol
                className="results"
                aria-label="Survey observations"
                start={page * 8 + 1}
              >
                {rows.slice(page * 8, page * 8 + 8).map((r, i) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      className="record"
                      id={`record-${r.id}`}
                      onClick={() => inspectRecord(page * 8 + i)}
                    >
                      <i className={r.status} />
                      <span>
                        {r.dive} · #{r.id}
                        <small>
                          {r.date} · {statusLabels[r.status]}
                          <br />
                          {r.cruise} ·{" "}
                          {r.depth === null
                            ? "Depth unrecorded"
                            : `${r.depth} m`}
                        </small>
                      </span>
                      <ChevronRight />
                    </button>
                  </li>
                ))}
              </ol>
              <div className="spread">
                <button
                  type="button"
                  disabled={!page}
                  onClick={() => {
                    paginate(page - 1);
                    focusPanel(".record");
                  }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={(page + 1) * 8 >= rows.length}
                  onClick={() => {
                    paginate(page + 1);
                    focusPanel(".record");
                  }}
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
                describe non-detections in video intervals with visible seabed.{" "}
                <a href="https://api.crossref.org/works/10.12681/mms.40914">
                  Citation metadata
                </a>{" "}
                · DOI 10.12681/mms.40914. The archive and the study use
                different dive selections. This atlas counts the downloadable
                file.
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
                GEBCO Bathymetric Compilation Group 2026 (2026) <ExternalLink />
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
          guide={{
            synthetic: pack.synthetic,
            inspect: inspectRecord,
            compare: () => openCoverage(null),
            frontier: () => openCoverage("oldest"),
          }}
          obscured={overlay}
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
            fromList.current = null;
            show("Atlas");
            select(r[0], r);
          }}
          grid={grid}
          candidate={current}
          cells={cells}
          compare={(k) => {
            setCells(
              cells.includes(k)
                ? cells.filter((c) => c !== k)
                : [...cells.slice(-1), k],
            );
            if (small) reveal();
          }}
        />
        <button
          type="button"
          className="mobile filters glass"
          hidden={overlay}
          onClick={() => {
            show("Atlas");
            reveal();
          }}
        >
          <SlidersHorizontal />
          {pack.latest !== pack.revision ? "Pinned snapshot · " : ""}
          {pack.synthetic ? "Synthetic demo · " : ""}
          {metric
            ? "Frontier Finder"
            : layer === "Coverage"
              ? "Compare cells"
              : "Filters"}{" "}
          · {fmt(rows.length)}
        </button>
      </main>
    </>
  );
}
export function canyon(pack: Awaited<ReturnType<typeof load>>) {
  return validView(params, pack) ? (
    <App pack={pack} />
  ) : (
    <div className="loading">
      <h2>Invalid map link</h2>
      <p>A filter, location or record in this link is unavailable.</p>
      <a href={`?release=${pack.revision}`}>Reset this snapshot</a>
    </div>
  );
}
