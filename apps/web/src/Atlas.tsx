import { useEffect, useRef, useMemo, useState } from "react";
import {
  Plus,
  Minus,
  LocateFixed,
  Navigation2,
  Layers3,
  Grid2x2,
} from "lucide-react";
import type { Pack, Row } from "../../../packages/contracts";
import {
  cell,
  mapProjection,
  markers,
  nearby,
  studyCell,
  lookup,
  utm,
  descriptions,
  type Point,
  type Bins,
} from "../../../packages/science";
import { MapGuide } from "./MapGuide";
import { relief } from "./terrain";
export type Camera = Point & { zoom: number };
export const home = { lon: 3.443, lat: 42.537, zoom: 1 };
export const colors = {
  positive: "#ff916b",
  absence: "#89ede6",
  review: "#ffdc73",
};
export const coords = (p: Point) =>
  `${p.lat.toFixed(4)}° N   ${p.lon.toFixed(4)}° E`;
export type Layer = "Relief" | "Coverage" | "Origins";
type Props = {
  guide: Pick<
    React.ComponentProps<typeof MapGuide>,
    "inspect" | "compare" | "frontier" | "synthetic"
  >;
  obscured: boolean;
  pack: Pack;
  bins: Bins | null | undefined;
  rows: Row[];
  selected?: Row;
  camera: Camera;
  move: (p: Camera) => void;
  select: (group: Row[]) => void;
  layer: Layer;
  change: (l: Layer) => void;
  grid: number;
  candidate?: string;
  cells: string[];
  compare: (key: string) => void;
};
export function Atlas({
  guide,
  obscured,
  pack,
  bins,
  rows,
  selected,
  camera,
  move,
  select,
  layer,
  change,
  grid,
  cells,
  candidate,
  compare,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, resize] = useState([800, 600]),
    [w, h] = size;
  const [pointer, hover] = useState<Point | null>(null);
  const [notice, announce] = useState("");
  const cursor = pointer ?? camera;
  const source = layer === "Origins";
  const surface = useMemo(() => relief(pack, source), [pack, source]);
  const { scale, ratio } = mapProjection(w, h, camera.zoom);
  const X = (lon: number) => w / 2 + (lon - camera.lon) * scale * ratio,
    Y = (lat: number) => h / 2 - (lat - camera.lat) * scale;
  const point = (x: number, y: number) => ({
    lon: camera.lon + (x - w / 2) / scale / ratio,
    lat: camera.lat - (y - h / 2) / scale,
  });
  const symbols = useMemo(
    () => (layer === "Coverage" ? [] : markers(rows, X, Y, w, h)),
    [rows, camera, w, h, layer],
  );
  const drag = useRef<{ x: number; y: number; cam: Camera } | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() =>
      resize([canvas.clientWidth, canvas.clientHeight]),
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const el = ref.current,
      ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpi = Math.min(devicePixelRatio, 2);
    el.width = w * dpi;
    el.height = h * dpi;
    ctx.scale(dpi, dpi);
    ctx.fillStyle = "#061725";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(surface, X(3), Y(42.8), ratio * scale, 0.6 * scale);
    ctx.font = '11px "IBM Plex Mono",monospace';
    const spacing = camera.zoom > 2 ? 0.01 : 0.05;
    for (const axis of ["lon", "lat"] as const) {
      const start = axis === "lon" ? point(0, 0).lon : point(0, h).lat;
      for (let i = 0; i < 55; i++) {
        const v = (Math.ceil(start / spacing) + i) * spacing;
        const x = axis === "lon" ? X(v) : 0,
          y = axis === "lat" ? Y(v) : 0;
        if (x > w || y < 0) break;
        ctx.fillStyle = "rgba(200,245,255,.115)";
        ctx.fillRect(x, y, axis === "lon" ? 1 : w, axis === "lat" ? 1 : h);
        if (axis === "lat" && y > 95 && y < h - 110) {
          ctx.fillStyle = "#a5d0dc";
          ctx.fillText(`${v.toFixed(2)}° N`, 12, y - 6);
        }
      }
    }
    if (layer === "Coverage") {
      if (!bins) return;
      const [ax, ay] = utm.forward(Object.values(point(0, h))),
        [bx, by] = utm.forward(Object.values(point(w, 0)));
      for (
        let i = Math.floor(ax / grid) - 2;
        i <= Math.ceil(bx / grid) + 2;
        i++
      ) {
        for (
          let j = Math.floor(ay / grid) - 2;
          j <= Math.ceil(by / grid) + 2;
          j++
        ) {
          const key = `${i},${j}`,
            bin = bins.get(key),
            n = bin?.events || 0,
            reviewOnly = !!bin?.review && !n,
            active = cells.includes(key);
          const [lon, lat] = utm.inverse([(i + 0.5) * grid, (j + 0.5) * grid]);
          if (
            lon < 3.33 ||
            lon > 3.67 ||
            lat < 42.33 ||
            lat > 42.67 ||
            !lookup(pack, { lon, lat })?.tid
          )
            continue;
          ctx.beginPath();
          for (const [a, b] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ]) {
            const [x, y] = utm.inverse([(i + a) * grid, (j + b) * grid]);
            ctx.lineTo(X(x), Y(y));
          }
          ctx.closePath();
          ctx.fillStyle = reviewOnly
            ? "#ffbd3c99"
            : n
              ? `rgba(75,248,207,${Math.min(0.9, 0.2 + n * 0.14)})`
              : "rgba(2,12,35,.42)";
          ctx.fill();
          ctx.strokeStyle = active ? "white" : "#8bdad551";
          ctx.lineWidth = active ? 2 : 0.65;
          ctx.stroke();
          if ((active || n || reviewOnly) && (grid * scale) / 111000 > 12) {
            ctx.fillStyle = "#fff";
            ctx.textAlign = "center";
            ctx.fillText(
              active
                ? cells.indexOf(key)
                  ? "B"
                  : "A"
                : reviewOnly
                  ? "?"
                  : String(n),
              X(lon),
              Y(lat) + 4,
            );
          }
        }
      }
      if (candidate) {
        const [i, j] = candidate.split(",").map(Number);
        const [lon, lat] = utm.inverse([(i + 0.5) * grid, (j + 0.5) * grid]);
        ctx.beginPath();
        ctx.arc(
          X(lon),
          Y(lat),
          Math.max(11, ((grid * scale) / 111000) * 0.76),
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = "#09212e";
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.strokeStyle = "#ffca78";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = "#032535";
      ctx.lineWidth = 0.85;
      for (const { x, y, rows: members } of symbols) {
        const status = members[0].status;
        ctx.fillStyle = colors[status];
        ctx.globalAlpha = status === "absence" ? 0.74 : 1;
        if (status === "absence") ctx.fillRect(x - 1, y - 1, 2.4, 2.4);
        else {
          ctx.beginPath();
          if (status === "review") {
            ctx.moveTo(x, y - 5);
            ctx.lineTo(x + 4, y + 3);
            ctx.lineTo(x - 4, y + 3);
            ctx.closePath();
          } else
            ctx.arc(
              x,
              y,
              Math.min(5.5, 3.3 + Math.log2(members.length) * 0.48),
              0,
              Math.PI * 2,
            );
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      if (selected) {
        const x = X(selected.lon),
          y = Y(selected.lat);
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }, [
    surface,
    w,
    h,
    camera,
    symbols,
    selected,
    bins,
    layer,
    cells,
    grid,
    candidate,
  ]);
  function zoom(factor: number, p: Point = camera) {
    const z = Math.max(0.55, Math.min(25, camera.zoom * factor)),
      d = camera.zoom / z;
    move({
      zoom: z,
      lon: p.lon + (camera.lon - p.lon) * d,
      lat: p.lat + (camera.lat - p.lat) * d,
    });
  }
  function pick(p: Point) {
    if (layer === "Coverage") {
      const key = cell(p, grid);
      if (studyCell(pack, key, grid)) {
        compare(key);
        announce("");
      } else announce("Choose an ocean cell inside the survey grid.");
      return;
    }
    const group = nearby(symbols, X(p.lon), Y(p.lat));
    announce(group.length ? "" : "No matching survey symbol at this position.");
    select(group);
  }
  const reading = lookup(pack, cursor);
  const km =
    [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10]
      .filter((v) => (v * scale) / 111 < 125)
      .pop() || 0.05;
  return (
    <section
      className="map"
      aria-label="Canyon map"
      aria-hidden={obscured}
      inert={obscured}
    >
      <span className="sr" id="map-keys">
        Arrows pan. Hold Shift for small steps. Plus and minus zoom. Enter
        selects the centre. Observations lists survey records.
      </span>
      <canvas
        ref={ref}
        aria-label="Canyon map. Use Observations for keyboard selection."
        aria-describedby="map-keys"
        onFocus={() => hover(null)}
        onPointerLeave={() => hover(null)}
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, cam: camera };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          hover(point(e.nativeEvent.offsetX, e.nativeEvent.offsetY));
          if (d)
            move({
              ...d.cam,
              lon: d.cam.lon - (e.clientX - d.x) / scale / ratio,
              lat: d.cam.lat + (e.clientY - d.y) / scale,
            });
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5)
            pick(point(e.nativeEvent.offsetX, e.nativeEvent.offsetY));
        }}
        onWheel={(e) =>
          zoom(
            Math.exp(-e.deltaY * 0.002),
            point(e.nativeEvent.offsetX, e.nativeEvent.offsetY),
          )
        }
        onKeyDown={(e) => {
          const k = e.key;
          if (e.ctrlKey || e.altKey || e.metaKey) return;
          if (k === "Enter" || k === " ") {
            e.preventDefault();
            hover(null);
            pick(camera);
            return;
          }
          if (!k.startsWith("Arrow") && k !== "+" && k !== "-") return;
          hover(null);
          announce("");
          const step = e.shiftKey ? 6 : 60;
          if (k === "+" || k === "-") zoom(k === "+" ? 1.5 : 1 / 1.5);
          if (k.startsWith("Arrow")) {
            e.preventDefault();
            move({
              ...camera,
              ...point(
                w / 2 +
                  (k === "ArrowRight" ? step : k === "ArrowLeft" ? -step : 0),
                h / 2 +
                  (k === "ArrowDown" ? step : k === "ArrowUp" ? -step : 0),
              ),
            });
          }
        }}
      />
      <span className="aim" aria-hidden="true">
        +
      </span>
      <span className="keyhint glass">Arrows pan · Enter selects centre</span>
      <div role="status" className={notice ? "mapNotice glass" : "sr"}>
        {notice}
      </div>
      <div className="modes glass">
        {(["Relief", "Coverage", "Origins"] as const).map((l, i) => (
          <button
            type="button"
            key={l}
            aria-pressed={layer === l}
            onClick={() => {
              announce("");
              change(l);
            }}
          >
            {i === 1 ? <Grid2x2 /> : i === 0 ? <Layers3 /> : null}
            {l}
          </button>
        ))}
      </div>
      <div className="compass">
        <b>N</b>
        <Navigation2 fill="currentColor" />
      </div>
      <div className="zoom glass">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(1.5)}>
          <Plus />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => zoom(1 / 1.5)}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label="Reset view"
          onClick={() => move(home)}
        >
          <LocateFixed />
        </button>
      </div>
      <div className="legend glass">
        <MapGuide {...guide} rows={rows} />
        {layer === "Relief" ? (
          <>
            <div className="pointKey">
              <strong>Lacaze-Duthiers Canyon</strong>
              <div>
                <i className="positive" />
                Coral detected
              </div>
              <div>
                <i className="absence" />
                Neither coral reported
              </div>
              <div>
                <i className="review" />
                Needs review
              </div>
            </div>
            Seafloor depth <div className="bar" />
            <div className="spread">
              <span>0 m</span>
              <span>450</span>
              <span>900+ m</span>
            </div>
          </>
        ) : layer === "Coverage" ? (
          <div role="status">
            {bins === null ? (
              "Coverage unavailable"
            ) : !bins ? (
              "Computing survey coverage…"
            ) : (
              <>
                <b>Survey coverage</b>
                <div>
                  <i className="absence" /> Number · distinct dives
                </div>
                <div>
                  <i className="review" /> ? · review only
                </div>
                Dark · no matching records
              </>
            )}
          </div>
        ) : (
          "Teal · direct methods / Amber · other grid sources / Gray · land"
        )}
      </div>
      <div className="scale" style={{ width: (km * scale) / 111 }}>
        {km < 1 ? `${km * 1000} m` : `${km} km`}
      </div>
      <div
        className="readout"
        aria-live={pointer ? "off" : "polite"}
        aria-atomic="true"
      >
        <span>{coords(cursor)}</span>
        <span>
          {reading
            ? reading.tid
              ? -reading.elevation +
                " m · " +
                (descriptions[reading.tid] || "Unknown")
              : "Land"
            : "Beyond grid"}
        </span>
        <span>GEBCO 2026 · 15″</span>
      </div>
    </section>
  );
}
