import { Science } from "./Science";
import {
  surveyNote,
  coverageNote,
} from "../../../../packages/science/evidence";
import { useEffect, useMemo, useState, useRef } from "react";
import {
  Plus,
  Minus,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { type Row, statusLabels } from "../../../../packages/contracts";
import { cell, studyCell, utm } from "../../../../packages/science";
import { capture, type Release } from "../notebook/capture";
import { Launch } from "../notebook/Launch";
import { useCoverage } from "../useCoverage";
import { relief } from "../terrain";

type Props = { pack: Release; anchor: Row };

function Seabed({
  pack,
  anchor,
  rows,
}: {
  pack: Release;
  anchor: Row;
  rows: Row[];
}) {
  const [zoom, scaleBy] = useState(1);
  const canvas = useRef<HTMLCanvasElement>(null);
  const surface = useMemo(() => relief(pack, false), [pack]);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    function paint() {
      if (!el) return;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const width = el.clientWidth * 2,
        height = el.clientHeight * 2;
      el.width = width;
      el.height = height;
      const scale = Math.min(width, height) * 13 * zoom;
      const x = (lon: number) =>
        width * 0.5 + (lon - anchor.lon) * scale * 0.737;
      const y = (lat: number) => height * 0.48 - (lat - anchor.lat) * scale;
      ctx.drawImage(surface, x(3), y(42.8), scale * 0.737, scale * 0.6);
      for (const r of rows) {
        ctx.fillStyle =
          r.status === "positive"
            ? "#ff8551"
            : r.status === "review"
              ? "#ffdc73"
              : "#77d6e5";
        ctx.beginPath();
        if (r.status === "positive")
          ctx.arc(x(r.lon), y(r.lat), 7, 0, Math.PI * 2);
        else if (r.status === "review") {
          ctx.moveTo(x(r.lon), y(r.lat) - 8);
          ctx.lineTo(x(r.lon) + 7, y(r.lat) + 6);
          ctx.lineTo(x(r.lon) - 7, y(r.lat) + 6);
        } else ctx.rect(x(r.lon) - 3, y(r.lat) - 3, 6, 6);
        ctx.fill();
      }
      ctx.strokeStyle = "white";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x(anchor.lon), y(anchor.lat), 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    paint();
    return () => observer.disconnect();
  }, [surface, anchor, rows, zoom]);
  return (
    <>
      {" "}
      <canvas
        aria-label="Seabed relief with survey positions centred on the selected record"
        ref={canvas}
      />
      <div className="plotControls">
        <button
          type="button"
          aria-label="Zoom in on survey"
          disabled={zoom >= 16}
          onClick={() => scaleBy(zoom * 2)}
        >
          <Plus />
        </button>
        <button
          type="button"
          aria-label="Zoom out of survey"
          disabled={zoom === 1}
          onClick={() => scaleBy(zoom / 2)}
        >
          <Minus />
        </button>
      </div>
    </>
  );
}

export function Evidence({ pack, anchor }: Props) {
  const all = useMemo(
    () =>
      pack.rows.filter(
        (r) => r.cruise === anchor.cruise && r.dive === anchor.dive,
      ),
    [pack, anchor],
  );
  const measured = useMemo(() => all.filter((r) => r.depth !== null), [all]);
  const [known, limit] = useState(() => history.state?.measured !== false);
  const rows = known ? measured : all;
  const [index, select] = useState(() => {
    const saved = rows.findIndex((r) => r.id === history.state?.record);
    return saved < 0 ? rows.indexOf(anchor) : saved;
  });
  const r = rows[index];
  useEffect(() => {
    if (location.hash === "#evidence")
      history.replaceState({ record: r.id, measured: known }, "");
  }, [known, r.id]);
  const chart = useMemo(() => {
    const max = rows.reduce((m, p) => Math.max(m, p.depth ?? 0), 1);
    return rows.map((p, i) =>
      p.depth === null ? null : (
        <circle
          key={p.id}
          cx={5 + (490 * i) / Math.max(1, rows.length - 1)}
          cy={4 + (50 * p.depth) / max}
          r="2.8"
          fill="#84ebdf"
        />
      ),
    );
  }, [rows]);
  const atlas = `?release=${pack.revision}&id=${r.id}&x=${r.lon}&y=${r.lat}&z=4`;
  return (
    <div className="survey">
      <Science
        read={() => ({
          ...surveyNote(r, pack, `Observation #${r.id}`),
          art: "The points are plotted over gridded terrain. The relief is a visual reconstruction.",
        })}
      />
      <div className="plot">
        <Seabed pack={pack} anchor={r} rows={all} />
        <small>
          {pack.synthetic ? "Synthetic relief" : "GEBCO relief"} · {r.dive} · ●
          Detected　■ Neither reported　▲ Review
        </small>
      </div>
      <div className="sheet">
        <div className="overline">
          Observation #{r.id}
          <a aria-label="Close evidence" href="#life">
            <X />
          </a>
        </div>
        <h1 tabIndex={-1}>{statusLabels[r.status]}</h1>
        <p>{r.description}</p>
        {r.status !== "positive" && (
          <p>
            {r.status === "review"
              ? "The flags alone are inconclusive."
              : "Neither coral was reported at this point. It may occur elsewhere."}
          </p>
        )}
        <dl>
          {Object.entries({
            Depth: r.depth === null ? "Unrecorded" : `${r.depth} m`,
            Date: r.date,
            Cruise: r.cruise,
            Dive: r.dive,
            Vehicle: r.method || "Unrecorded",
            "Source rows": r.members.join(", "),
          }).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {!pack.synthetic && (
          <a
            href="https://doi.org/10.17882/105454"
            target="_blank"
            rel="noreferrer"
          >
            SEANOE · Fabri et al. <ArrowUpRight />
          </a>
        )}
        <div className="series">
          <div>
            Survey depth · source order{" "}
            <span>
              {index + 1} / {rows.length}
            </span>
          </div>
          <label>
            <input
              type="checkbox"
              checked={known}
              onChange={(e) => {
                const next = e.target.checked ? measured : all;
                limit(e.target.checked);
                select(Math.max(0, next.indexOf(r)));
              }}
            />{" "}
            Recorded depths only ({measured.length} of {all.length})
          </label>
          <div className="seriesStatus" aria-live="polite">
            #{r.id} · {r.depth === null ? "Depth unrecorded" : `${r.depth} m`} ·{" "}
            {statusLabels[r.status]}
          </div>
          <svg
            viewBox="0 0 500 60"
            aria-label="Reported depths only, increasing downwards"
            role="img"
          >
            {chart}
            <path
              d={`M${5 + (490 * index) / Math.max(1, rows.length - 1)} 0v60`}
              stroke="#ff9669"
              strokeWidth="4"
            />
          </svg>
          <div>
            <button
              type="button"
              aria-label="Previous observation"
              disabled={!index}
              onClick={() => select(index - 1)}
            >
              <ChevronLeft />
            </button>
            <input
              aria-label="Observation in dive"
              type="range"
              min="0"
              max={rows.length - 1}
              value={index}
              onChange={(e) => select(+e.target.value)}
            />
            <button
              type="button"
              aria-label="Next observation"
              disabled={index === rows.length - 1}
              onClick={() => select(index + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <Launch
          label="Save to notebook"
          capture={() =>
            capture(
              pack,
              {
                x: r.lon,
                y: r.lat,
                z: 4,
                layer: "Relief",
                cruise: r.cruise,
                year: "",
                dive: r.dive,
                depth: "all",
                show: ["positive", "absence", "review"],
                grid: 500,
                cells: [],
              },
              pack.rows.filter(
                (p) =>
                  p.cruise === r.cruise &&
                  p.dive.toLowerCase().includes(r.dive.toLowerCase()),
              ),
              `Observation #${r.id}`,
              r,
            )
          }
        />
        <a href={atlas}>
          Open in research atlas <ArrowUpRight />
        </a>
      </div>
    </div>
  );
}

export function Gaps({ pack, anchor }: Props) {
  const bins = useCoverage(pack.rows, 500, true);
  const origin = cell(anchor, 500);
  const [selected, pick] = useState(origin);
  const [x, y] = origin.split(",").map(Number);
  const stats = bins?.get(selected);
  const [i, j] = selected.split(",").map(Number);
  const [lon, lat] = utm.inverse([(i + 0.5) * 500, (j + 0.5) * 500]);
  const route = `?release=${pack.revision}&layer=Coverage&grid=500&cell=${selected}&x=${lon}&y=${lat}&z=4`;
  return (
    <div className="gapScene">
      {bins && (
        <Science read={() => coverageNote(pack, selected, route, stats)} />
      )}
      <div>
        <div className="overline">Gulf of Lion · Survey coverage</div>
        <h1 tabIndex={-1}>What’s missing?</h1>
        <a href="#coverage">
          Explore global evidence <ArrowUpRight />
        </a>
        <p>
          Each square spans 500 metres. Select one to count records from the
          canyon survey. A dash means no records here in this release. Coral
          could still live there.
        </p>
        {bins && (
          <div className="gapRead" aria-live="polite">
            <b>
              {stats
                ? stats.records +
                  (stats.records === 1 ? " survey record" : " survey records")
                : "No survey records"}
            </b>
            <p>
              {stats
                ? `${stats.events} ${stats.events === 1 ? "dive" : "dives"} with accepted evidence · ${stats.detected} with detections · ${stats.review} records in review`
                : "A gap in these surveys tells us nothing about other expeditions."}
            </p>
            <a href={route}>
              Compare in atlas <ArrowUpRight />
            </a>
          </div>
        )}
      </div>
      {bins ? (
        <div>
          <div className="tileGrid">
            {Array.from({ length: 25 }, (_, n) => {
              const key = [x + (n % 5) - 2, y + 2 - Math.floor(n / 5)].join(
                ",",
              );
              const count = bins.get(key)?.records;
              const valid = studyCell(pack, key, 500);
              return (
                <button
                  type="button"
                  key={key}
                  disabled={!valid}
                  className={count ? "sampled" : ""}
                  aria-pressed={selected === key}
                  aria-label={`Square ${n + 1}, ${valid ? `${count ?? 0} records` : "outside study"}`}
                  onClick={() => pick(key)}
                >
                  {valid ? (count?.toLocaleString("en-US") ?? "–") : "×"}
                </button>
              );
            })}
          </div>
          <small>North ↑ · Coral sighting at centre · × Outside study</small>
        </div>
      ) : (
        <p role="status">
          {bins === null
            ? "Survey coverage unavailable"
            : "Counting observations…"}
        </p>
      )}
    </div>
  );
}
