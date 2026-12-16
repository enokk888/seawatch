import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Search, RotateCcw } from "lucide-react";
import {
  coordinate,
  destination,
  formatPoint,
  sample,
  sources,
  type Grid,
  type Position,
} from "../../../../packages/science/world";
import type { Manifest, Place } from "../../../../packages/contracts/life";
import { worldData } from "./load";
import { drawTerrain, patch, type Scene } from "./terrainScene";
import "./world.css";

export const initialScene: Scene = {
  angle: 32,
  tilt: 51,
  scale: 20,
  lines: true,
  flat: false,
  radius: 28,
};
export function readScene(params: URLSearchParams) {
  const num = (key: string, min: number, max: number, fallback: number) => {
    const n = Number(params.get(key));
    return params.has(key) && Number.isInteger(n) && n >= min && n <= max
      ? n
      : fallback;
  };
  return {
    angle: num("az", 0, 359, 32),
    tilt: num("tilt", 15, 72, 51),
    scale: num("ex", 1, 40, 20),
    flat: params.get("flat") === "1",
    lines: params.get("lines") !== "0",
    radius: [16, 28, 44].includes(Number(params.get("span")))
      ? Number(params.get("span"))
      : 28,
  };
}
export function useWorld(meta: Manifest, enabled: boolean) {
  const [pack, set] = useState<Awaited<ReturnType<typeof worldData>>>();
  const [failed, fail] = useState(false);
  const [attempt, again] = useState(0);
  useEffect(() => {
    if (!enabled || !meta.world) return;
    let live = true;
    worldData(meta.world)
      .then((v) => {
        if (live) set(v);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [meta, enabled, attempt]);
  return {
    pack,
    retry: failed
      ? () => {
          fail(false);
          again((i) => i + 1);
        }
      : null,
    message: !meta.world
      ? "This snapshot has no numeric world grid."
      : failed
        ? "World grid or place index unavailable. Check this snapshot."
        : pack
          ? ""
          : "Opening terrain and place index…",
  };
}
const normalize = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[-‐–]/g, " ");
type Target = Position & { id?: number; name?: string };
export function Finder({
  places,
  select,
}: {
  places: Place[];
  select: (p: Target) => void;
}) {
  const [text, set] = useState("");
  const q = normalize(text.trim()),
    point = coordinate(text);
  const results = useMemo(
    () =>
      q
        ? places.filter((p) => normalize(p.name).includes(q))
        : [563, 1990, 2057].flatMap((id) => places.filter((p) => p.id === id)),
    [places, q],
  );
  return (
    <div className="finder">
      <label htmlFor="place">Find a seafloor feature</label>
      <div className="input">
        <Search />
        <input
          id="place"
          type="search"
          placeholder="Name or latitude, longitude"
          value={text}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (point || results[0]))
              select(point || results[0]);
          }}
        />
      </div>
      <small>
        {q
          ? point
            ? "Coordinates"
            : results.length
              ? results.length === 1
                ? "1 match"
                : `${results.length.toLocaleString("en-US")} matches`
              : "No matching features. Try 11.37, 142.59."
          : "Explore · " +
            places.length.toLocaleString("en-US") +
            " named features"}
      </small>
      {point ? (
        <button type="button" onClick={() => select(point)}>
          {formatPoint(point)}
          <ChevronRight />
        </button>
      ) : (
        results.slice(0, 8).map((p) => (
          <button type="button" key={p.id} onClick={() => select(p)}>
            {p.name}
            <ChevronRight />
          </button>
        ))
      )}
      {results.length > 8 && (
        <small>Showing the first eight. Type more to narrow the list.</small>
      )}
    </div>
  );
}
export function Reading({ grid, target }: { grid: Grid; target: Target }) {
  const v = sample(grid, target);
  return (
    <div className="gridSample">
      <div>
        <b>{v.elevation.toLocaleString("en-US")} m</b> · signed elevation
      </div>
      <span>
        {sources[v.tid]} · TID {v.tid}
      </span>
      <small>Nearest 0.25° sample · {formatPoint(v)}</small>
    </div>
  );
}
export function Terrain({
  grid,
  target,
  view,
  locate,
  update,
}: {
  grid: Grid;
  target: Target;
  view: Scene;
  update: (v: Scene) => void;
  locate: (p: Position) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    drag = useRef<number[]>([]);
  const hit = useRef<ReturnType<typeof drawTerrain>>(undefined);
  const mesh = useMemo(
    () => patch(grid, target, view.radius),
    [grid, target, view.radius],
  );
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const render = () => {
      hit.current = drawTerrain(canvas, mesh, view);
    };
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    render();
    return () => ro.disconnect();
  }, [mesh, view]);
  const rotate = (a: number, t: number) =>
    update({
      ...view,
      angle: ((Math.round(a) % 360) + 360) % 360,
      tilt: Math.max(15, Math.min(72, Math.round(t))),
    });
  return (
    <div className="terrainScene">
      <div className="terrainTitle">
        <h2>{target.name || "Terrain window"}</h2>
        <span>
          {formatPoint(target)} · {view.radius / 2}° across
        </span>
      </div>
      <canvas
        ref={ref}
        tabIndex={0}
        aria-label="Local terrain. Drag or use arrow keys to rotate and tilt in 3D. Tap or use Shift and arrow keys to recenter."
        onKeyDown={(e) => {
          if (!e.key.startsWith("Arrow")) return;
          if (view.flat || e.shiftKey) {
            e.preventDefault();
            locate(
              destination(
                target,
                e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0,
                e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0,
              ),
            );
            return;
          }
          e.preventDefault();
          rotate(
            view.angle +
              (e.key === "ArrowLeft" ? -5 : e.key === "ArrowRight" ? 5 : 0),
            view.tilt +
              (e.key === "ArrowUp" ? -5 : e.key === "ArrowDown" ? 5 : 0),
          );
        }}
        onPointerDown={(e) => {
          drag.current = [e.clientX, e.clientY, view.angle, view.tilt];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!view.flat && drag.current.length) {
            const [x, y, a, t] = drag.current;
            rotate(a + (e.clientX - x) * 0.55, t + (e.clientY - y) * 0.35);
          }
        }}
        onPointerUp={(e) => {
          const [x, y] = drag.current;
          if (Math.hypot(e.clientX - x, e.clientY - y) > 5) return;
          const vertex = hit.current?.(
            e.nativeEvent.offsetX,
            e.nativeEvent.offsetY,
          );
          if (vertex && (vertex.east || vertex.north))
            locate(destination(target, vertex.east, vertex.north));
        }}
        onLostPointerCapture={() => {
          drag.current = [];
        }}
      />
      <div className="terrainFoot">
        <small className="terrainHint">
          {view.flat
            ? "Tap or use arrows to recenter"
            : "Drag to rotate · Tap to recenter"}
        </small>
        <Reading grid={grid} target={target} />
        <div className="terrainScale">
          <span>−10 km</span>
          <i />
          <span>0 m</span>
          <span>Land</span>
        </div>
        <div className="terrainControls">
          <button
            type="button"
            aria-pressed={!view.flat}
            onClick={() => update({ ...view, flat: !view.flat })}
          >
            3D
          </button>
          <button
            type="button"
            aria-pressed={view.lines}
            onClick={() => update({ ...view, lines: !view.lines })}
          >
            Contours · 1 km
          </button>
          <select
            aria-label="Terrain width"
            value={view.radius}
            onChange={(e) =>
              update({ ...view, radius: Number(e.target.value) })
            }
          >
            {[16, 28, 44].map((r) => (
              <option key={r} value={r}>
                {r / 2}°
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-label="Reset terrain view"
            onClick={() => update(initialScene)}
          >
            <RotateCcw />
          </button>
        </div>
        {!view.flat && (
          <label>
            Vertical exaggeration · {view.scale}×
            <input
              type="range"
              min="1"
              max="40"
              value={view.scale}
              onChange={(e) =>
                update({ ...view, scale: Number(e.target.value) })
              }
            />
          </label>
        )}
      </div>
    </div>
  );
}
