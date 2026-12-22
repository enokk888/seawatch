import { useMemo, useEffect, useRef, useState } from "react";
import {
  globePixel,
  projectGlobe,
  regions,
  sites,
  type Site,
} from "../../../../packages/science/life";
import {
  wrap,
  clampLat,
  type Position,
} from "../../../../packages/science/world";
import { Retry } from "./Recovery";
import { picture } from "./load";

export function Globe({
  asset,
  link,
  center: origin,
  onMove,
  locate,
}: {
  asset: string;
  center: Position;
  onMove: (p: Position) => void;
  locate?: (p: Position) => void;
  link: (s: Site) => string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [pixels, set] = useState<ImageData>();
  const [attempt, again] = useState(0);
  const [error, fail] = useState(false);
  const center = useMemo(() => [origin.lon, origin.lat], [origin]);
  const drag = useRef<number[]>([]);
  const [moving, move] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    picture(asset, controller.signal)
      .then((img) => {
        if (controller.signal.aborted) {
          img.close();
          return;
        }
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d");
        if (!ctx) throw Error("Canvas unavailable");
        ctx.drawImage(img, 0, 0);
        img.close();
        set(ctx.getImageData(0, 0, c.width, c.height));
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [asset, attempt]);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !pixels) return;
    const size = moving ? 300 : 840;
    canvas.width = size;
    canvas.height = size;
    drawEarth(ctx, pixels, size, center[0], center[1]);
  }, [pixels, center, moving]);
  function position(lon: number, lat: number) {
    onMove({
      lon: wrap(lon),
      lat: clampLat(lat),
    });
  }
  return (
    <div className="orbit">
      {error ? (
        <div role="alert">
          <p>Globe unavailable</p>
          <Retry
            name="globe"
            action={() => {
              fail(false);
              again((i) => i + 1);
              requestAnimationFrame(() => ref.current?.focus());
            }}
          />
        </div>
      ) : (
        <div className="sphere">
          <canvas
            aria-label="Ocean globe. Drag or use arrow keys to rotate."
            tabIndex={0}
            ref={ref}
            onPointerDown={(e) => {
              drag.current = [e.clientX, e.clientY, ...center];
              e.currentTarget.setPointerCapture(e.pointerId);
              move(true);
            }}
            onPointerMove={(e) => {
              if (moving) {
                const [x, y, lon, lat] = drag.current;
                position(
                  lon + (x - e.clientX) * 0.3,
                  lat + (e.clientY - y) * 0.3,
                );
              }
            }}
            onPointerUp={(e) => {
              move(false);
              const [x, y] = drag.current;
              if (!locate || Math.hypot(x - e.clientX, y - e.clientY) > 5)
                return;
              const bounds = e.currentTarget.getBoundingClientRect();
              const p = globePixel(
                (2 * (e.clientX - bounds.left)) / bounds.width - 1,
                1 - (2 * (e.clientY - bounds.top)) / bounds.height,
                origin.lon,
                origin.lat,
              );
              if (p) locate({ lon: p[0], lat: p[1] });
            }}
            onPointerCancel={() => move(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter") locate?.(origin);
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                position(
                  center[0] +
                    (e.key === "ArrowRight"
                      ? 10
                      : e.key === "ArrowLeft"
                        ? -10
                        : 0),
                  center[1] +
                    (e.key === "ArrowUp"
                      ? 10
                      : e.key === "ArrowDown"
                        ? -10
                        : 0),
                );
              }
            }}
          />
          {locate && pixels && <i className="worldTarget" />}
          {pixels &&
            regions.map((r) => {
              const [a, b, c, d] = sites[r].bounds;
              const point = projectGlobe(
                (a + c) / 2,
                (b + d) / 2,
                center[0],
                center[1],
              );
              return (
                point && (
                  <a
                    className="sitepin"
                    key={r}
                    href={link(r)}
                    style={{
                      left: `${50 + 50 * point[0]}%`,
                      top: `${50 - 50 * point[1]}%`,
                    }}
                  >
                    {sites[r].title}
                  </a>
                )
              );
            })}
        </div>
      )}
      <code>
        Drag to rotate · {center[1].toFixed(1)}° lat · {center[0].toFixed(1)}°
        lon{locate && <span> · Tap or press Enter for terrain</span>}
      </code>
    </div>
  );
}

export function drawEarth(
  ctx: CanvasRenderingContext2D,
  pixels: ImageData,
  size: number,
  lon: number,
  lat: number,
) {
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const a = (2 * x + 1) / size - 1,
        b = 1 - (2 * y + 1) / size,
        p = globePixel(a, b, lon, lat);
      if (!p) continue;
      const i = 4 * (y * size + x),
        j =
          4 *
          (Math.min(
            pixels.height - 1,
            Math.floor(((90 - p[1]) * pixels.height) / 180),
          ) *
            pixels.width +
            Math.floor(((p[0] + 180) * pixels.width) / 360));
      const z = Math.sqrt(1 - a * a - b * b),
        light = 0.55 + 0.47 * z - 0.33 * a + 0.15 * b;
      for (let k = 0; k < 3; k++)
        img.data[i + k] =
          pixels.data[j + k] * light + (1 - z) ** 4 * (k === 0 ? 36 : 116);
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}
