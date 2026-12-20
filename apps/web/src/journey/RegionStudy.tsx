import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Check,
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import {
  openRegions,
  type Regions,
  type Destination,
} from "../../../../packages/contracts/regions";
import {
  labels,
  counts,
  regionNote,
  locationAt,
  gap,
} from "../../../../packages/science/regions";
import type { Diary } from "./diary";
import "./regions.css";

type Props = { diary: Diary; site: Destination };
export function RegionStudy({
  dialog,
  diary,
  requested,
  site,
}: Props & {
  dialog: RefObject<HTMLDialogElement | null>;
  requested: boolean;
}) {
  const [pack, load] = useState<Regions>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    fail(false);
    openRegions(diary.synthetic, controller.signal)
      .then((p) => {
        if (!controller.signal.aborted) load(p);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [attempt, diary.synthetic, requested]);
  return createPortal(
    <dialog
      className="regionStudy"
      ref={dialog}
      aria-label={labels[site]}
      data-site={site}
      onPointerUp={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="regionBody">
        <div className="regionTop">
          <span>
            <ChartNoAxesColumn />{" "}
            {diary.synthetic
              ? "Synthetic exercise"
              : {
                  kelp: "Monterey Bay · PISCO",
                  arctic: "Baffin Bay · NOAA / NSIDC",
                  abyss: "North Pacific · GEBCO",
                }[site]}
          </span>
          <button
            aria-label="Close regional evidence"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {pack ? (
          <Study key={site} data={pack} diary={diary} site={site} />
        ) : failed ? (
          <div role="alert">
            Regional data unavailable. The illustrated dive is still available.
            <button type="button" onClick={() => retry(attempt + 1)}>
              Retry regional data
            </button>
          </div>
        ) : (
          <p role="status">Opening the regional study…</p>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
function Study({ data: p, site, diary }: Props & { data: Regions }) {
  const [i, select] = useState(
    site === "arctic"
      ? Math.min(5, p.arctic.length - 1)
      : site === "abyss"
        ? p.abyss.tid.indexOf(44)
        : 0,
  );
  const [saved, mark] = useState<number[]>([]);
  const note = regionNote(p, site, i);
  const kelp = site === "kelp",
    ice = site === "arctic",
    terrain = site === "abyss";
  const s = p.kelp[i],
    m = p.arctic[i];
  const bars = terrain
    ? []
    : ice
      ? p.arctic.map((r) => r.percent)
      : p.kelp.map((r) => counts(r.bins).plants);
  const max = ice ? 100 : Math.max(1, ...bars.map((v) => v ?? 0));
  const title = kelp
    ? "A diver’s kelp count"
    : ice
      ? "A year of sea ice"
      : "How deep is the plain?";
  const name = kelp
    ? s.site.replaceAll("_", " ")
    : ice
      ? `${months[i]} ${m.date.slice(0, 4)}`
      : "Grid depth";
  const number = kelp
    ? counts(s.bins).plants
    : ice
      ? m.percent === null
        ? "—"
        : `${m.percent}%`
      : `${(-p.abyss.elevation[i]).toLocaleString("en-US")} m`;
  const scale = kelp
    ? "Giant kelp · individuals per 60 m²"
    : ice
      ? "Monthly ice concentration · 0–100%"
      : "15 arc-second grid · North up";
  return (
    <>
      <h2>{title}</h2>
      <p>
        {kelp
          ? "Compare individual survey transects. These counts cover giant kelp over 1 m tall. A single kelp can have many stipes, the stalks that support its blades."
          : ice
            ? "Each bar estimates the fraction of one 25 km cell covered by ice. Choose a month to follow the seasonal changes."
            : "Explore the depth grid around 13° N, 141° W. Amber cells show where soundings constrain the grid. Select a cell to inspect its depth."}
      </p>
      <div className="regionChart">
        <small>{scale}</small>
        {terrain ? (
          <Plain data={p} index={i} select={select} />
        ) : (
          <>
            <div className="regionalBars">
              {bars.map((v, j) => {
                const label = ice ? months[j] : p.kelp[j].field.slice(0, 4);
                return (
                  <button
                    type="button"
                    key={label}
                    aria-pressed={i === j}
                    aria-label={
                      label +
                      " · " +
                      (v === null ? "Unavailable" : v + (ice ? "%" : " kelp"))
                    }
                    onClick={() => select(j)}
                  >
                    <span>
                      <i
                        style={{
                          height:
                            v === null
                              ? "0"
                              : `${Math.max(2, (100 * v) / max)}%`,
                        }}
                        data-empty={v === 0}
                      />
                      {v === null ? "?" : null}
                    </span>
                    <b>{label}</b>
                  </button>
                );
              })}
            </div>
            <div className="regionStep">
              <button
                type="button"
                aria-label="Previous reading"
                disabled={i === 0}
                onClick={() => select(i - 1)}
              >
                <ChevronLeft />
              </button>
              <span>{name}</span>
              <button
                type="button"
                aria-label="Next reading"
                disabled={i === bars.length - 1}
                onClick={() => select(i + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        )}
        <div className="regionValue" aria-live="polite">
          <strong>{number}</strong>
          <div>
            {kelp ? (
              <>
                {s.field} · Transect {s.transect}
                <br />
                {note.depth ?? "Depth unavailable"} · {s.zone}
              </>
            ) : ice ? (
              <>
                {m.date} · Monthly mean
                <br />
                {m.sd === null
                  ? "Spread unavailable"
                  : `Standard deviation · ${m.sd} pp`}
              </>
            ) : (
              <>
                {p.abyss.tid[i] === 44
                  ? "Sounding constrained"
                  : "Gravity prediction"}
                <br />
                {p.synthetic ? "Practice" : locationAt(p.abyss.n, i)}
              </>
            )}
          </div>
        </div>
      </div>
      <section aria-live="polite">
        <h3>
          {kelp
            ? "Two dates for one survey"
            : ice
              ? "Reading the estimate"
              : "Where soundings help"}
        </h3>
        <p>{note.fact}</p>
        {ice && (
          <p>{note.method}. Standard deviation is in percentage points.</p>
        )}
        {kelp && (
          <p>
            The field date comes from the original year, month and day columns.
            The shared OBIS date remains under review.
          </p>
        )}
      </section>
      <div className="regionLimit">
        <b>{gap}</b>
        <p>
          {kelp
            ? "We can’t infer today’s canopy at the camera from historical counts across different sites and zones."
            : ice
              ? "We found no matching beluga sightings in this window. Ice concentration cannot locate openings or measure thickness."
              : "We could verify neither an animal record nor a multibeam footprint here. Other surveys or animals may be present."}
        </p>
      </div>
      <button
        type="button"
        className="regionSave"
        disabled={saved.includes(i)}
        onClick={() => {
          diary.record({
            kind: "regional",
            label: `${labels[site]} · ${note.date ?? `Cell ${i}`} · ${number}`,
            region: {
              kelp: "Monterey Bay",
              arctic: "Baffin Bay",
              abyss: "North Pacific",
            }[site],
            evidence: note,
          });
          if (!diary.warning) mark([...saved, i]);
        }}
      >
        {saved.includes(i) ? (
          <>
            <Check />
            Saved in journal
          </>
        ) : (
          <>
            <BookOpen />
            Save to journal
          </>
        )}
      </button>
      {diary.warning && <p role="alert">{diary.warning}</p>}
      {kelp && (
        <details>
          <summary>Counts by stipes per kelp</summary>
          <table>
            <thead>
              <tr>
                <th>Stipes per kelp</th>
                <th>Individuals</th>
              </tr>
            </thead>
            <tbody>
              {s.bins.map(([size, count]) => (
                <tr key={size}>
                  <td>{size}</td>
                  <td>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>{note.method}. Depth is the diver’s estimate when supplied.</p>
        </details>
      )}
      <details>
        <summary>Sources &amp; search limits</summary>
        <p>
          {note.art} {note.limit}
        </p>
        {!p.synthetic && (
          <>
            <p>
              {kelp
                ? "Within 36.54–36.74° N, 122.01–121.81° W, five selected OBIS events matched the original swaths by field key and station. OBIS quantities were excluded to avoid counting the same kelp twice."
                : ice
                  ? "Cell containing 73° N, 65° W. The beluga search spans 72.9–73.1° N, 65.1–64.9° W. No records matched in OBIS."
                  : "12.9–13.1° N, 141.1–140.9° W. OBIS and NOAA’s footprint index returned zero matches. One GBIF lead has conflicting location flags and no depth. It is excluded."}{" "}
              Checked {p.checked}.
            </p>
            <div className="regionLinks">
              <a href={note.url} target="_blank" rel="noreferrer">
                {note.source} ↗
              </a>
              <a
                href={p.queries[kelp ? "sample" : ice ? "beluga" : "obis"]}
                target="_blank"
                rel="noreferrer"
              >
                OBIS query ↗
              </a>
              {terrain && (
                <>
                  <a href={p.queries.tracks} target="_blank" rel="noreferrer">
                    NOAA footprints ↗
                  </a>
                  <a
                    href="https://www.gbif.org/occurrence/4103885957"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Excluded GBIF record ↗
                  </a>
                  <a
                    href="https://www.gebco.net/gebco-tid-grid"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Grid source types ↗
                  </a>
                </>
              )}
            </div>
          </>
        )}
        <p>{note.credit ?? note.source}</p>
        <p>
          {note.record}
          <br />
          Snapshot · {p.revision}
        </p>
      </details>
    </>
  );
}

function Plain({
  data: p,
  index,
  select,
}: {
  data: Regions;
  index: number;
  select: (i: number) => void;
}) {
  const { elevation: z, n, tid } = p.abyss;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [mask, highlight] = useState(true);
  const min = Math.min(...z),
    max = Math.max(...z);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    for (let j = 0; j < z.length; j++) {
      const x = j % n,
        y = n - 1 - Math.floor(j / n);
      const t = (z[j] - min) / (max - min || 1);
      ctx.fillStyle =
        mask && tid[j] === 44
          ? "#ffbb77"
          : `hsl(${238 - t * 59} 57% ${15 + t * 52}%)`;
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }, [mask, z, tid, min, max, n]);
  const move = (x: number, y: number) =>
    select(
      Math.max(0, Math.min(n - 1, x)) + n * Math.max(0, Math.min(n - 1, y)),
    );
  const x = index % n,
    y = Math.floor(index / n);
  const next = () => {
    const j = tid.indexOf(44, index + 1);
    select(j === -1 ? tid.indexOf(44) : j);
  };
  return (
    <>
      <button
        className="plainCells"
        type="button"
        aria-label="Depth cells. Use arrows to explore or Enter for the next sounding."
        onClick={(e) => {
          if (!e.detail) {
            next();
            return;
          }
          const b = e.currentTarget.getBoundingClientRect();
          move(
            Math.floor(((e.clientX - b.left) * n) / b.width),
            n - 1 - Math.floor(((e.clientY - b.top) * n) / b.height),
          );
        }}
        onKeyDown={(e) => {
          const direction = {
            ArrowUp: [0, 1],
            ArrowDown: [0, -1],
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
          }[e.key];
          if (direction) {
            e.preventDefault();
            move(x + direction[0], y + direction[1]);
          }
        }}
      >
        <canvas ref={canvas} width={8 * n} height={8 * n} />
        <span
          style={{
            left: `${((x + 0.5) / n) * 100}%`,
            top: `${((n - y - 0.5) / n) * 100}%`,
          }}
        />
      </button>
      <div className="depthKey">
        <span>{-min} m</span>
        <i />
        <span>{-max} m</span>
      </div>
      <div className="regionStep">
        <button
          aria-label={`Soundings · ${tid.filter((v) => v === 44).length} of ${tid.length} cells`}
          aria-pressed={mask}
          type="button"
          onClick={() => highlight(!mask)}
        >
          ● {tid.filter((v) => v === 44).length} of {tid.length} cells
        </button>
        <button type="button" onClick={next}>
          Next sounding <ChevronRight />
        </button>
      </div>
    </>
  );
}
