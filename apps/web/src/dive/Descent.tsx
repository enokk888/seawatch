import { Science } from "../journey/Science";
import { temperatureNote } from "../../../../packages/science/evidence";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLine, X, Crosshair } from "lucide-react";
import { statusLabels, type Pack } from "../../../../packages/contracts";
import type { Water } from "../../../../packages/contracts/dive";
import {
  type section,
  type corridor,
  column,
} from "../../../../packages/science/dive";
import { descent, encounters } from "../../../../packages/science/descent";
import { fmt, km, position } from "./Profile";
import { terrain, paint } from "./scene";
import "./descent.css";

export function Descent({
  pack,
  p,
  records,
  water,
  day,
  width,
  level,
  setLevel,
}: {
  pack: Pack;
  p: ReturnType<typeof section>[number];
  records: ReturnType<typeof corridor>;
  water: Water;
  day: number;
  width: number;
  level: number;
  setLevel: (i: number) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [active, enter] = useState(false);
  const [depth, move] = useState(0);
  const bed = p.bottom;
  const d = descent(depth, bed, water.depths);
  const z = d?.z ?? 0;
  const scene = useRef<HTMLCanvasElement>(null);
  const mesh = useMemo(
    () => (active ? terrain(pack, p) : []),
    [active, pack, p],
  );
  const nearby = useMemo(
    () => encounters(active ? records : [], p.metres, bed ?? 0),
    [active, records, p, bed],
  );
  const model = useMemo(() => column(water, day, p), [water, day, p]);
  useEffect(() => {
    if (!active) return;
    ref.current?.showModal();
    const canvas = scene.current;
    if (!canvas) return;
    const step = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      const delta = e.deltaMode ? e.deltaY * 8 : e.deltaY / 3;
      move((v) => Math.max(0, Math.min(bed ?? 0, v + delta)));
    };
    canvas.addEventListener("wheel", step, { passive: false });
    return () => canvas.removeEventListener("wheel", step);
  }, [active, bed]);
  useEffect(() => {
    const canvas = scene.current;
    if (!active || !canvas) return;
    const render = () => {
      canvas.width = Math.round(canvas.clientWidth * 1.35);
      canvas.height = Math.round(canvas.clientHeight * 1.35);
      paint(canvas, mesh, z);
    };
    render();
    const resize = new ResizeObserver(render);
    resize.observe(canvas);
    return () => resize.disconnect();
  }, [active, mesh, z]);
  const matches = nearby.located.filter((r) => Math.abs(r.depth - z) <= 25);
  const nearest = matches.reduce<(typeof matches)[number] | undefined>(
    (a, b) => (!a || Math.abs(b.depth - z) < Math.abs(a.depth - z) ? b : a),
    undefined,
  );
  const marks = useMemo(
    () => [...new Set(nearby.located.map((v) => Math.round(v.depth)))],
    [nearby],
  );
  const days = nearest
    ? (Date.parse(nearest.row.date) - Date.parse(water.days[day].day)) /
      86400000
    : 0;
  const timing =
    days === 0
      ? "same day as model"
      : `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days < 0 ? "before" : "after"} model`;
  const details = nearest
    ? [
        `#${nearest.row.id}`,
        nearest.row.date,
        `${nearest.depth} m`,
        `${fmt(nearest.offset, 0)} m lateral`,
        `${fmt(Math.abs(nearest.metres - p.metres), 0)} m along`,
        `${matches.length} in band`,
        timing,
      ].join(" · ")
    : "A gap in survey evidence cannot establish absence.";
  const next = nearby.located.find((r) => r.depth > z + 25);
  const value = d && d.index >= 0 ? model.values[d.index] : null;
  const drag = useRef({ y: 0, depth: 0 });
  return (
    <>
      <button
        type="button"
        className="launch"
        disabled={!bed}
        title={bed ? "Explore the water column" : "No seabed depth here"}
        onClick={() => {
          move(Math.round(Math.min(bed ?? 0, water.depths[level])));
          enter(true);
        }}
      >
        <ArrowDownToLine />
        Immersive dive
      </button>
      <dialog
        ref={ref}
        className="sub"
        aria-label="Immersive descent"
        onClose={() => {
          if (d && d.index >= 0) setLevel(d.index);
          enter(false);
        }}
      >
        {active && d && bed !== null && (
          <>
            <div className="drow subhead">
              <div>
                <b>
                  {water.synthetic
                    ? "Synthetic demo"
                    : "Lacaze-Duthiers Canyon"}
                </b>
                <small>
                  {position(p)} · {km(p.metres)} from A
                </small>
              </div>
              <Science
                inline
                read={() =>
                  temperatureNote(
                    water.days[day].day,
                    d.index < 0 ? undefined : water.depths[d.index],
                    value,
                    water.synthetic,
                  )
                }
              />
              <button type="button" onClick={() => ref.current?.close()}>
                <X />
                Exit dive
              </button>
            </div>
            <div className="port">
              <canvas
                ref={scene}
                onPointerDown={(e) => {
                  drag.current = { y: e.clientY, depth: z };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId))
                    move(
                      Math.min(
                        bed,
                        Math.max(
                          0,
                          drag.current.depth +
                            ((e.clientY - drag.current.y) * bed) /
                              e.currentTarget.clientHeight,
                        ),
                      ),
                    );
                }}
              />
              <div className="gauge">
                <small>DEPTH</small>
                <strong>{z} m</strong>
                <span>
                  {d.clearance === 0
                    ? "At seabed"
                    : `${d.clearance} m above bed`}
                </span>
              </div>
              <Crosshair className="sight" />
              <div className="tape" aria-hidden="true">
                {Array.from({ length: 7 }, (_, i) => z + (i - 3) * 25).map(
                  (n) => (
                    <span key={n}>{n < 0 || n > bed ? "" : `${n} ─`}</span>
                  ),
                )}
              </div>
              <div className="caption">
                Facing north ·{" "}
                {water.synthetic ? "Synthetic relief" : "GEBCO relief"}
                <br />
                Illustrative perspective, light &amp; particles
              </div>
            </div>
            <div className="helm">
              <label className="drow">
                <span>Surface · 0 m</span>
                <span className="gesture">Scroll or drag the scene</span>
                <span>Bed · {bed} m</span>
                <input
                  aria-label="Immersive depth"
                  type="range"
                  min={0}
                  max={bed}
                  value={z}
                  aria-valuetext={`${z} m, ${d.clearance} m above seabed`}
                  onChange={(e) => move(+e.target.value)}
                />
              </label>
              <div className="marks" aria-hidden="true">
                {marks.map((depth) => (
                  <i key={depth} style={{ left: `${(100 * depth) / bed}%` }} />
                ))}
              </div>
              <div className="instruments" aria-live="polite">
                <div>
                  <small>
                    {water.synthetic ? "Demo model" : "Copernicus"} ·{" "}
                    {water.days[day].day}
                  </small>
                  <h2>{value == null ? "Model gap" : `${fmt(value, 3)} °C`}</h2>
                  <p>
                    Daily potential temperature · {km(model.offset)} to cell
                    <br />
                    {d.index < 0
                      ? "Outside sampled depth bands"
                      : `${fmt(water.depths[d.index], 1)} m model level${value == null ? " · masked or unavailable" : ""}`}
                  </p>
                </div>
                <div>
                  <small>
                    {water.synthetic ? "Demo survey" : "SEANOE"} · ±25 m depth
                  </small>
                  <h2>
                    {nearest
                      ? statusLabels[nearest.row.status]
                      : "No matching survey rows"}
                  </h2>
                  <p>{details}</p>
                  <button
                    type="button"
                    disabled={!next}
                    onClick={() => next && move(next.depth)}
                  >
                    {next
                      ? `Next depth band · ${next.depth} m`
                      : "No deeper band"}
                  </button>
                </div>
              </div>
              <small>
                Survey ticks within ±500 m along the {km(width)} corridor ·{" "}
                {nearby.missing} missing depths · {nearby.below} deeper than
                this bed. Survey depths stay at their recorded values.
              </small>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
