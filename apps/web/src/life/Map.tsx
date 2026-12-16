import { useEffect, useMemo, useRef, useState } from "react";
import { LocateFixed, Minus, Plus, MapPin } from "lucide-react";
import type {
  Manifest,
  Occurrence,
  Species,
} from "../../../../packages/contracts/life";
import {
  pigments,
  regions,
  sites,
  type Site,
} from "../../../../packages/science/life";
import { Retry } from "./Recovery";
import { picture } from "./load";
export type Layer = "Relief" | "Habitat" | "Confidence" | "Origins";
type Props = {
  site: Site;
  target?: { lon: number; lat: number };
  locate?: (p: { lat: number; lon: number }) => void;
  meta: Manifest;
  layer: Layer;
  rows: Occurrence[];
  year: number | null;
  taxa: Map<number, Species>;
  pick: (rows: Occurrence[]) => void;
  selected?: Occurrence;
  link: (s: Site) => string;
};
const clamp = (a: number, b: number, v: number) => Math.max(a, Math.min(b, v));

async function overlay(layer: Layer, meta: Manifest, signal: AbortSignal) {
  if (layer === "Relief") return null;
  const image = await picture(
    meta.images[
      layer === "Origins"
        ? "origins"
        : layer === "Habitat"
          ? "habitat"
          : "confidence"
    ],
    signal,
  );
  if (layer !== "Confidence") return image;
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Missing canvas");
  ctx.drawImage(image, 0, 0);
  image.close();
  const pixels = ctx.getImageData(0, 0, c.width, c.height);
  const colors = [
    [0, 0, 0],
    [244, 150, 95],
    [247, 216, 118],
    [59, 199, 179],
  ];
  let valid = 0;
  for (let i = 0; i < pixels.data.length; i += 4) {
    const code = pixels.data[i];
    if (!pixels.data[i + 3] || !code) {
      pixels.data[i + 3] = 0;
      continue;
    }
    if (!colors[code]) throw Error("Unknown confidence code");
    pixels.data.set(colors[code], i);
    valid++;
  }
  if (!valid) throw Error("Empty confidence layer");
  ctx.putImageData(pixels, 0, 0);
  return c;
}

export function SeaMap({
  site,
  target,
  locate,
  meta,
  layer,
  rows,
  year,
  taxa,
  pick,
  selected,
  link,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, resize] = useState([800, 600]),
    [width, height] = size;
  const [base, setBase] = useState<ImageBitmap>();
  const [overlayResult, setOverlay] = useState<{
    layer: Layer;
    image: Awaited<ReturnType<typeof overlay>>;
  }>();
  const surface =
    overlayResult?.layer === layer ? overlayResult.image : undefined;
  const [baseAttempt, retryBase] = useState(0);
  const [attempt, retry] = useState(0);
  const [failed, fail] = useState(false);
  const [missing, markMissing] = useState(false);
  const [center, move] = useState([0.5, 0.5, 1]);
  const [cx, cy, z] = center;
  const [cursor, hover] = useState("");
  const drag = useRef<number[]>([]);
  const world = site === "world";
  const [w, s, e, n] = sites[site].bounds;
  const ratio = ((e - w) * Math.cos(((s + n) * Math.PI) / 360)) / (n - s);
  const W =
      (world
        ? Math.min(width, height * ratio)
        : Math.min(width * 1.04, height * ratio * 1.12)) * z,
    H = W / ratio;
  useEffect(() => {
    if (!selected) return;
    const zx = (selected.lon - w) / (e - w),
      zy = (n - selected.lat) / (n - s);
    move((prev) => [zx, zy, Math.max(1.7, prev[2])]);
  }, [selected, w, e, n, s]);
  const x = (lon: number) => ((lon - w) / (e - w) - cx) * W + width / 2,
    y = (lat: number) => ((n - lat) / (n - s) - cy) * H + height / 2;
  const project = (a: number, b: number) => [
    (cx + (a - width / 2) / W) * (e - w) + w,
    n - (cy + (b - height / 2) / H) * (n - s),
  ];
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      resize([el.clientWidth, el.clientHeight]),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    let bitmap: ImageBitmap | undefined;
    picture(meta.images[site], controller.signal)
      .then((image) => {
        if (controller.signal.aborted) {
          image.close();
          return;
        }
        bitmap = image;
        setBase(image);
      })
      .catch(() => {
        if (!controller.signal.aborted) markMissing(true);
      });
    return () => {
      controller.abort();
      bitmap?.close();
    };
  }, [meta, site, baseAttempt]);
  useEffect(() => {
    const controller = new AbortController();
    let bitmap: ImageBitmap | undefined;
    fail(false);
    setOverlay(undefined);
    overlay(layer, meta, controller.signal)
      .then((image) => {
        if (image instanceof ImageBitmap) bitmap = image;
        if (controller.signal.aborted) {
          bitmap?.close();
          return;
        }
        setOverlay({ layer, image });
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => {
      controller.abort();
      bitmap?.close();
    };
  }, [layer, meta, attempt]);
  const marks = useMemo(() => {
    const bins = new Map<
      number,
      { a: number; b: number; group: Occurrence[] }
    >();
    for (const r of rows) {
      const a = x(r.lon),
        b = y(r.lat);
      if (a < 0 || b < 0 || a > width || b > height) continue;
      const key = Math.floor(a / 12) + 100000 * Math.floor(b / 12);
      const old = bins.get(key);
      if (old) old.group.push(r);
      else bins.set(key, { a, b, group: [r] });
    }
    return Array.from(bins.values());
  }, [rows, center, width, height]);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !base) return;
    const dpi = Math.min(2, devicePixelRatio);
    canvas.width = width * dpi;
    canvas.height = height * dpi;
    ctx.scale(dpi, dpi);
    ctx.filter = world
      ? "brightness(.81) saturate(.9)"
      : "brightness(.56) saturate(1.25)";
    ctx.drawImage(base, x(w), y(n), W, H);
    ctx.filter = "none";
    if (surface) {
      ctx.globalAlpha = layer === "Origins" ? 0.85 : 0.78;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(surface, x(w), y(n), W, H);
      ctx.globalAlpha = 1;
    }
    for (const { a, b, group } of marks) {
      const t = taxa.get(group[0].taxon);
      if (!t) continue;
      const mixed = group.some((r) => r.taxon !== t.id);
      ctx.fillStyle = mixed ? "#fff" : pigments[t.group];
      ctx.strokeStyle = "#082333";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(a, b, Math.min(10, 4 + Math.log2(group.length)), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (year !== null && group.some((r) => r.year === year)) {
        ctx.strokeStyle = "#ffda82";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(
          a,
          b,
          Math.min(10, 4 + Math.log2(group.length)) + 3,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
    }
    if (selected) {
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(selected.lon), y(selected.lat), 14, 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [base, surface, marks, center, width, height, selected, layer, year]);
  function update(a: number, b: number, zoom: number) {
    const limit = (v: number, dim: number, len: number) => {
      const m = Math.min(0.5, dim / (2 * len));
      return clamp(m, 1 - m, v);
    };
    move([
      limit(a, width, (W * zoom) / z),
      limit(b, height, (H * zoom) / z),
      zoom,
    ]);
  }
  function zoom(f: number, a = width / 2, b = height / 2) {
    const next = clamp(1, world ? 6 : 20, z * f);
    update(
      cx + ((a - width / 2) / W) * (1 - z / next),
      cy + ((b - height / 2) / H) * (1 - z / next),
      next,
    );
  }
  return (
    <>
      <canvas
        ref={ref}
        aria-label={
          world
            ? "World map. Drag or use arrows to pan, plus and minus to zoom, Enter to inspect the centre."
            : "Regional atlas. Drag to pan, use plus and minus to zoom. Species and records are available in the guide."
        }
        tabIndex={0}
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          drag.current = [ev.clientX, ev.clientY, cx, cy];
        }}
        onPointerMove={(ev) => {
          const [a, b] = project(
            ev.nativeEvent.offsetX,
            ev.nativeEvent.offsetY,
          );
          hover(
            a < w || a > e || b < s || b > n
              ? ""
              : `${Math.abs(b).toFixed(3) + (b >= 0 ? "° N" : "° S")} · ${Math.abs(a).toFixed(3)}${a >= 0 ? "° E" : "° W"}`,
          );
          if (drag.current.length) {
            const [i, j, u, v] = drag.current;
            update(u + (i - ev.clientX) / W, v + (j - ev.clientY) / H, z);
          }
        }}
        onPointerCancel={() => {
          drag.current = [];
        }}
        onPointerUp={(ev) => {
          const [i, j] = drag.current;
          drag.current = [];
          if (!base || Math.hypot(i - ev.clientX, j - ev.clientY) > 5) return;
          if (world) {
            const [lon, lat] = project(
              ev.nativeEvent.offsetX,
              ev.nativeEvent.offsetY,
            );
            if (lon >= w && lon <= e && lat >= s && lat <= n)
              locate?.({ lon, lat });
            return;
          }
          const distance = (m: (typeof marks)[number]) =>
            Math.hypot(
              m.a - ev.nativeEvent.offsetX,
              m.b - ev.nativeEvent.offsetY,
            );
          const nearest = marks
            .filter((m) => distance(m) < 16)
            .sort((a, b) => distance(a) - distance(b))[0];
          pick(nearest?.group ?? []);
        }}
        onWheel={(ev) =>
          zoom(
            Math.exp(-ev.deltaY * 0.002),
            ev.nativeEvent.offsetX,
            ev.nativeEvent.offsetY,
          )
        }
        onKeyDown={(ev) => {
          const k = ev.key;
          if (k === "Enter" && world)
            locate?.({ lon: w + cx * (e - w), lat: n - cy * (n - s) });
          if (k === "+" || k === "-") zoom(k === "+" ? 1.5 : 1 / 1.5);
          if (k.startsWith("Arrow")) {
            ev.preventDefault();
            update(
              cx + (k === "ArrowLeft" ? -50 : k === "ArrowRight" ? 50 : 0) / W,
              cy + (k === "ArrowUp" ? -50 : k === "ArrowDown" ? 50 : 0) / H,
              z,
            );
          }
        }}
      />
      {failed || missing ? (
        <div className="mapstatus mapFailure glass" role="alert">
          <b>{missing ? "Relief" : layer} unavailable</b>
          <span>
            {missing
              ? "The background map could not be verified."
              : world
                ? "Only relief is shown."
                : "Relief and survey points are still available."}
          </span>
          <Retry
            name="map"
            action={() => {
              if (missing) {
                markMissing(false);
                retryBase((i) => i + 1);
              }
              if (failed) {
                fail(false);
                retry((i) => i + 1);
              }
              ref.current?.focus({ preventScroll: true });
            }}
          />
        </div>
      ) : (
        (!base || surface === undefined) && (
          <span className="mapstatus glass" role="status">
            Loading layer…
          </span>
        )
      )}
      {world && base && target && (
        <i
          className="worldTarget"
          style={{ left: x(target.lon), top: y(target.lat) }}
        />
      )}
      {world &&
        base &&
        regions.map((r) => {
          const [a, b, c, d] = sites[r].bounds;
          return (
            <a
              className="sitepin"
              style={{ left: x((a + c) / 2), top: y((b + d) / 2) }}
              href={link(r)}
              key={r}
            >
              <MapPin />
              {sites[r].title}
            </a>
          );
        })}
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
          aria-label="Reset map"
          onClick={() => move([0.5, 0.5, 1])}
        >
          <LocateFixed />
        </button>
      </div>
      <div className="readout">
        <span>{cursor || sites[site].ocean}</span>
        <span>
          {missing
            ? "Map unavailable"
            : !base || (surface === undefined && !failed)
              ? "Checking map…"
              : failed
                ? "GEBCO 2026 · Relief"
                : layer === "Confidence" || layer === "Habitat"
                  ? "EMODnet · EUSeaMap 2025"
                  : "GEBCO 2026 · WMS"}
        </span>
        <span>
          {world ? "World atlas" : `${sites[site].provider} · Selected records`}
        </span>
      </div>
    </>
  );
}
