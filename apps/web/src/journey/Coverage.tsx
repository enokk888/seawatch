import { useEffect, useMemo, useState } from "react";
import { Plus, Minus, RotateCcw } from "lucide-react";
import {
  observationGrids,
  type Manifest,
  type ObservationGrids,
} from "../../../../packages/contracts/life";
import {
  cellCentre,
  cellIndex,
  method,
  methods,
  nearby,
  occurrences,
} from "../../../../packages/science/coverage";
import {
  decodeGrid,
  formatPoint,
  sample,
  sources,
  type Grid,
} from "../../../../packages/science/world";
import { boundedCamera, type Camera } from "../../../../packages/science/orbit";
import { unzip } from "../life/load";
import { specimens } from "./specimens";
import "./coverage.css";

export const evidenceStart = { ...cellCentre(91 * 256 + 107), zoom: 0 };
export type Masks = { methods?: Uint8Array; records?: Uint8Array };
type Props = {
  meta: Manifest;
  revision: string;
  camera: Camera;
  move: (p: Camera) => void;
  paint: (layers: Masks) => void;
  failed: boolean;
};
const fmt = (n: number) => n.toLocaleString("en-US");
export function Coverage({
  meta,
  revision,
  camera,
  move,
  paint,
  failed,
}: Props) {
  const [id, pick] = useState<number>(135209);
  const [grid, terrain] = useState<Grid | null>();
  const [data, life] = useState<ObservationGrids | null>();
  const [attempt, retry] = useState(0);
  const [showBed, shade] = useState(true),
    [showLife, mark] = useState(true);
  const [previous, remember] = useState<Camera>();
  const [message, tell] = useState("");
  useEffect(() => {
    let current = true;
    terrain(undefined);
    life(undefined);
    if (meta.world)
      unzip(meta.world.grid)
        .then((r) => r.arrayBuffer())
        .then(decodeGrid)
        .then((g) => {
          if (current) terrain(g);
        })
        .catch(() => {
          if (current) terrain(null);
        });
    else terrain(null);
    if (meta.grids)
      unzip(meta.grids)
        .then((r) => r.json())
        .then((raw) => observationGrids.parse(raw))
        .then((g) => {
          if (current) life(g);
        })
        .catch(() => {
          if (current) life(null);
        });
    else life(null);
    return () => {
      current = false;
    };
  }, [meta, attempt]);
  const cells = data?.[id]?.cells;
  const stats = useMemo(
    () => (cells ? occurrences(cells) : undefined),
    [cells],
  );
  const classes = useMemo(() => grid?.tid.map(method), [grid]);
  useEffect(() => {
    paint({
      methods: showBed ? classes : undefined,
      records: showLife ? stats?.marks : undefined,
    });
  }, [paint, classes, stats, showBed, showLife]);
  const reading = grid && sample(grid, camera);
  const count = stats?.counts[cellIndex(camera)];
  const prior =
    previous && grid && stats
      ? {
          point: previous,
          count: stats.counts[cellIndex(previous)],
          tid: sample(grid, previous).tid,
        }
      : undefined;
  function seek(gap: boolean) {
    if (!stats) return;
    const point = nearby(camera, stats.counts, grid ?? undefined, gap);
    tell(point ? "" : "No other matching cell in this release.");
    if (point) {
      remember(camera);
      move({ ...point, zoom: 2 });
    }
  }
  return (
    <>
      <div className="orbitTools">
        {[1, -1, 0].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={
              n === 1 ? "Zoom in" : n === -1 ? "Zoom out" : "Reset globe"
            }
            onClick={() =>
              move(
                n
                  ? boundedCamera({ ...camera, zoom: camera.zoom + n })
                  : evidenceStart,
              )
            }
          >
            {n === 1 ? <Plus /> : n === -1 ? <Minus /> : <RotateCcw />}
          </button>
        ))}
      </div>
      <section className="voyCard coverageCard" aria-label="Ocean evidence">
        <div className="voyRow">
          <a href="#world">← Globe</a>
          <span>
            {meta.synthetic ? "Synthetic practice" : "Evidence atlas"}
          </span>
          <a href="#unknown">Canyon gaps ↗</a>
        </div>
        <h1 tabIndex={-1}>What do we know?</h1>
        <p>Tap the globe or use arrow keys to move the crosshair.</p>
        <div className="covPoint">{formatPoint(camera)}</div>
        {failed && (
          <p role="alert">
            Colour layers unavailable. The readings below still follow the
            centre.
          </p>
        )}
        <label className="covSwitch">
          <input
            type="checkbox"
            checked={showLife}
            onChange={() => mark(!showLife)}
          />
          Life records <span>OBIS · 1.40625° cells</span>
        </label>
        <select
          aria-label="Species on the globe"
          value={id}
          onChange={(e) => {
            pick(Number(e.target.value));
            tell("");
            mark(true);
          }}
        >
          {specimens.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {stats && cells && count !== undefined ? (
          <>
            <p aria-live="polite" className="covCount">
              <b>
                {count
                  ? fmt(count) + (count === 1 ? " record" : " records")
                  : "No records"}
              </b>{" "}
              in this cell
            </p>
            <small>
              {showLife && !failed ? "Gold marks" : "This snapshot has"}{" "}
              {fmt(cells.length)} cells worldwide with records. An empty cell
              may still contain this species or have been surveyed.
            </small>
            <div className="covSeek">
              <button type="button" onClick={() => seek(false)}>
                Find records
              </button>
              <button type="button" disabled={!grid} onClick={() => seek(true)}>
                Find a gap
              </button>
            </div>
            {prior && (
              <button
                className="covBack"
                type="button"
                onClick={() => {
                  remember(camera);
                  move(prior.point);
                }}
              >
                ↩ Compare with {formatPoint(prior.point)}
                <br />
                {fmt(prior.count)} {prior.count === 1 ? "record" : "records"} ·{" "}
                {sources[prior.tid]}
              </button>
            )}
            {message && <small role="status">{message}</small>}
          </>
        ) : data === undefined ? (
          <p role="status">Reading life records…</p>
        ) : (
          <p role="alert">Species grid unavailable.</p>
        )}
        <label className="covSwitch">
          <input
            type="checkbox"
            checked={showBed}
            onChange={() => shade(!showBed)}
          />
          Seabed sources <span>GEBCO · 0.25° spacing</span>
        </label>
        {reading ? (
          <>
            {showBed && !failed && (
              <div className="covKey">
                {methods.slice(1).map((label, i) => (
                  <span key={label} data-method={i + 1}>
                    {label}
                  </span>
                ))}
              </div>
            )}
            <p aria-live="polite" className="covBed">
              <b>{sources[reading.tid]}</b> · TID {reading.tid}
              <br />
              {methods[method(reading.tid)]} · {fmt(reading.elevation)} m
              elevation
            </p>
            <small>
              Nearest sample at {formatPoint(reading)}. A grid source alone
              cannot tell us whether anyone visited this cell.
            </small>
          </>
        ) : grid === null ? (
          <p role="alert">Seabed grid unavailable.</p>
        ) : (
          <p role="status">Reading seafloor data…</p>
        )}
        {(grid === null || data === null || (data && !cells)) && (
          <button
            className="voyAction"
            type="button"
            onClick={() => retry(attempt + 1)}
          >
            Retry evidence
          </button>
        )}
        <div className="voyRow">
          {!meta.synthetic && grid && (
            <a
              href="https://www.gebco.net/data-products-gridded-bathymetry-data/gebco2026-grid"
              target="_blank"
              rel="noreferrer"
            >
              GEBCO 2026 ↗
            </a>
          )}
          {grid && (
            <a
              href={`?explore=world&snapshot=${revision}&layer=Terrain&at=${camera.lat.toFixed(6)},${camera.lon.toFixed(6)}`}
            >
              Inspect terrain ↗
            </a>
          )}
          {!meta.synthetic && cells && (
            <a
              href={`https://api.obis.org/v3/occurrence/grid/3?taxonid=${id}`}
              target="_blank"
              rel="noreferrer"
            >
              Live OBIS query ↗
            </a>
          )}
        </div>
      </section>
    </>
  );
}
