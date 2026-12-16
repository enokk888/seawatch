import { useEffect, useMemo, useRef, useState } from "react";
import {
  Waves,
  Map as MapIcon,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
} from "lucide-react";
import { type load, statusLabels } from "../../../../packages/contracts";
import { caladu } from "../../../../packages/contracts/expedition";
import {
  events,
  type ExpeditionEvent,
} from "../../../../packages/science/expedition";
import { relief } from "../terrain";
import { colors, coords } from "../Atlas";
import { Launch } from "../notebook/Launch";
import { capture } from "../notebook/capture";
import "./log.css";

type Pack = Awaited<ReturnType<typeof load>>;
const count = (n: number) => n.toLocaleString("en-US");
const dateLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
function Overview({
  pack,
  event,
  all,
}: {
  pack: Pack;
  event: ExpeditionEvent;
  all: ExpeditionEvent[];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [detail, zoom] = useState(false);
  const span = detail
    ? Math.max(
        0.004,
        ...event.group.map(
          (r) =>
            Math.max(
              Math.abs(r.lat - event.centre.lat),
              Math.abs(r.lon - event.centre.lon) / 1.9,
            ) * 3,
        ),
      )
    : 0.1;
  const west = detail ? event.centre.lon - 0.95 * span : 3.33;
  const north = detail ? event.centre.lat + span / 2 : 42.6;
  const bar = detail ? 100 : 2000;
  const terrain = useMemo(() => relief(pack, false), [pack]);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!c || !canvas) return;
    const w = canvas.width,
      h = canvas.height;
    const x = (lon: number) => ((lon - west) / (1.9 * span)) * w;
    const y = (lat: number) => ((north - lat) / span) * h;
    c.drawImage(
      terrain,
      (west - 3) * terrain.width,
      ((42.8 - north) / 0.6) * terrain.height,
      1.9 * span * terrain.width,
      (span / 0.6) * terrain.height,
      0,
      0,
      w,
      h,
    );
    if (!detail)
      for (const other of all) {
        if (other.id === event.id) continue;
        c.fillStyle = "#e0f6ff99";
        for (const row of other.group)
          c.fillRect(x(row.lon) - 1.5, y(row.lat) - 1.5, 3, 3);
      }
    for (const status of ["absence", "review", "positive"] as const) {
      c.fillStyle = colors[status];
      c.strokeStyle = "#051e2c";
      for (const row of event.group) {
        if (row.status !== status) continue;
        const u = x(row.lon),
          v = y(row.lat);
        c.beginPath();
        if (status === "absence") c.rect(u - 3, v - 3, 6, 6);
        else if (status === "review") {
          c.moveTo(u, v - 6);
          c.lineTo(u + 5, v + 4);
          c.lineTo(u - 5, v + 4);
          c.closePath();
        } else c.arc(u, v, 4.7, 0, 2 * Math.PI);
        c.fill();
        c.stroke();
      }
    }
    if (detail) return;
    const u = x(event.centre.lon),
      v = y(event.centre.lat);
    const radius =
      Math.max(
        ...event.group.map((r) => Math.hypot(u - x(r.lon), v - y(r.lat))),
      ) + 22;
    c.beginPath();
    c.arc(u, v, radius, 0, 2 * Math.PI);
    c.strokeStyle = "#eafff8";
    c.lineWidth = 2;
    c.stroke();
  }, [terrain, event, all, west, north, span, detail]);
  return (
    <figure>
      <canvas
        ref={ref}
        width="980"
        height="700"
        role="img"
        aria-label={`Survey points for ${event.dive}, survey centre ${coords(event.centre)}. ${detail ? "Selected dive only." : "Other dives in gray."}`}
      />
      <button
        className="logZoom"
        type="button"
        aria-pressed={detail}
        onClick={() => zoom(!detail)}
      >
        {detail ? "Show canyon" : "Zoom to dive"}
      </button>
      <span
        className="logScale"
        style={{
          width: `${(100 * bar) / (span * 1.9 * 111320 * Math.cos((event.centre.lat * Math.PI) / 180))}%`,
        }}
      >
        {bar === 100 ? "100 m" : "2 km"}
      </span>
      <figcaption>
        {pack.synthetic ? "Synthetic relief" : "GEBCO 2026"} · North up{" "}
        {detail ? "" : "· Others in gray"}
      </figcaption>
    </figure>
  );
}
function Notes({
  event,
  synthetic,
}: {
  event: ExpeditionEvent;
  synthetic: boolean;
}) {
  return (
    <section className="lognotes">
      <h2>
        <BookOpen />{" "}
        {synthetic ? "Synthetic sequence notes" : "Ifremer field notes"}
      </h2>
      {event.sequences.length ? (
        <>
          <p>
            Approximate times and depths on the western canyon wall. The report
            gives no time zone. Footage reuse and synchronized positions remain
            unverified.
          </p>
          {event.sequences.map((s) => (
            <a
              key={s.page}
              href={`${caladu.url}#page=${s.page}`}
              target="_blank"
              rel="noreferrer"
            >
              <time dateTime={s.approximateClock}>~{s.approximateClock}</time>
              <strong>
                {s.subject}
                <small>About {s.approximateDepthM} m</small>
              </strong>
              <span>
                PDF p. {s.page} <ArrowUpRight />
              </span>
            </a>
          ))}
          <p>
            {caladu.authors} · {caladu.published}
            <br />
            <a href={caladu.url} lang="fr">
              {caladu.title}
            </a>
          </p>
        </>
      ) : (
        <p>
          No verified sequence for this dive in the indexed report. Use the
          atlas link below to inspect its observations.
        </p>
      )}
    </section>
  );
}
export function Log({ pack }: { pack: Pack }) {
  const all = useMemo(() => events(pack.rows), [pack]);
  const [id, pick] = useState(
    () =>
      new URLSearchParams(location.search).get("event") ??
      all.find((e) => e.sequences.length)?.id ??
      all[0]?.id,
  );
  const event = all.find((e) => e.id === id);
  const root = `?release=${pack.revision}`;
  useEffect(() => {
    document.title = "SeaWatch · CALADU expedition log";
    if (event)
      history.replaceState(
        null,
        "",
        `${root}&view=expedition&event=${encodeURIComponent(event.id)}`,
      );
  }, [event, root]);
  if (!event)
    return (
      <div className="loading">
        <h1>Expedition unavailable</h1>
        <p>
          {pack.synthetic ? "Synthetic demo · " : ""}No matching CALADU dive in
          this snapshot.
        </p>
        <a href={root}>Return to canyon</a>
      </div>
    );
  const query = new URLSearchParams({
    release: pack.revision,
    cruise: caladu.cruise,
    dive: event.dive,
    year: event.date.slice(0, 4),
    x: String(event.centre.lon),
    y: String(event.centre.lat),
    z: "6",
  });
  return (
    <div className="log">
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <a href={root}>
          <MapIcon /> Canyon atlas
        </a>
        <Launch
          capture={() =>
            capture(
              pack,
              {
                x: event.centre.lon,
                y: event.centre.lat,
                z: 6,
                layer: "Relief",
                cruise: caladu.cruise,
                year: event.date.slice(0, 4),
                dive: event.dive,
                depth: "all",
                show: ["positive", "absence", "review"],
                grid: 500,
                cells: [],
              },
              event.group,
              `${event.dive} · ${event.date}`,
            )
          }
        />
        {pack.synthetic && <b>Synthetic demo</b>}
      </header>
      <main>
        <div className="logtitle">
          <div>
            <small>GULF OF LION / JULY 2021</small>
            <h1>CALADU expedition log</h1>
          </div>
          <p>{all.length} survey dives · Lacaze-Duthiers Canyon</p>
        </div>
        {pack.latest !== pack.revision && (
          <p role="status">
            Pinned snapshot ·{" "}
            {pack.latest ? "differs from latest" : "latest unavailable"}
          </p>
        )}
        <fieldset className="dates">
          <legend className="sr">Survey dates</legend>
          {all.map((e) => (
            <button
              type="button"
              aria-pressed={e.id === id}
              key={e.id}
              onClick={() => pick(e.id)}
            >
              {dateLabel(e.date).slice(0, -5)}
              <small>{e.dive}</small>
            </button>
          ))}
        </fieldset>
        <div className="loggrid">
          <div>
            <Overview pack={pack} all={all} event={event} />
            <div className="logstats" aria-live="polite" aria-atomic="true">
              {(["positive", "absence", "review"] as const).map((s) => (
                <div key={s}>
                  <b>
                    {count(s === "review" ? event.summary.review : event[s])}
                  </b>
                  <small>
                    <i className={s} /> {statusLabels[s]}
                  </small>
                </div>
              ))}
            </div>
            <p>
              Survey positions can overlap. Point order and spacing cannot
              establish a vehicle track. A reported absence applies only at the
              sampled point.
            </p>
          </div>
          <div className="logdetail">
            <div aria-live="polite" aria-atomic="true">
              <small>
                <CalendarDays /> {dateLabel(event.date)} · {event.vehicles}
              </small>
              <h2>{event.dive}</h2>
              <p>
                {count(event.group.length)} observations ·{" "}
                {count(event.summary.missing)} without depth
                <br />
                {event.range
                  ? `Recorded depths ${event.range[0]}–${event.range[1]} m`
                  : "No recorded depths"}
              </p>
            </div>
            <Notes event={event} synthetic={pack.synthetic} />
            <a className="openSurvey" href={`?${query}`}>
              <MapIcon /> Explore this dive in the atlas <ArrowUpRight />
            </a>
            <p>
              {pack.synthetic ? (
                "Synthetic observations"
              ) : (
                <a href="https://doi.org/10.17882/105454">
                  Fabri, Lartaud &amp; Michez (2025) · SEANOE · CC BY 4.0
                </a>
              )}
              <br />
              Snapshot {pack.revision.slice(0, 12)} · Unsuitable for navigation
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
