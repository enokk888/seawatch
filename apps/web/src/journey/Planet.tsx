import { waters } from "./SwimFirst";
import { useDisplay } from "./Stills";
import { biomes, crossing } from "../../../../packages/science/biomes";
import {
  Layers,
  Fish,
  TreePine,
  Snowflake,
  Flame,
  Sparkles,
  Globe2,
  ChevronRight,
} from "lucide-react";
import { useMix } from "./Sound";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowUpRight,
  ArrowDown,
  Plus,
  Minus,
  RotateCcw,
  Pause,
  Play,
  SkipForward,
  LocateFixed,
} from "lucide-react";
import type { Row } from "../../../../packages/contracts";
import {
  type Camera,
  orbit,
  frame,
  atPixel,
  flight,
  pin,
  boundedCamera,
  zoomLimit,
} from "../../../../packages/science/orbit";
import {
  formatPoint,
  wrap,
  clampLat,
} from "../../../../packages/science/world";
import { sites } from "../../../../packages/science/life";
import type { Release } from "../notebook/capture";
import { openSite } from "../life/load";
import { Globe } from "../life/Globe";
import { renderer } from "./planetGL";
import { bedDepth } from "./Seafloor";
import "./planet.css";
import { Coverage, evidenceStart, type Masks } from "./Coverage";
import { Voyages } from "./Voyages";

type Props = {
  home?: (typeof waters)[number];
  coverage: boolean;
  expeditions: boolean;
  voyages: boolean;
  cinema: boolean;
  blocked: boolean;
  showFilm: (cut: number, second: number, site: number) => void;
  pack: Release;
  row: Row;
  camera: Camera;
  move: (p: Camera) => void;
};
type Trip = {
  start: Camera;
  progress: number;
  playing: boolean;
  end: "#life" | "#floor";
};
type Point = { x: number; y: number };
const separation = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const duration = 6800;
export function Planet({
  home,
  coverage,
  voyages,
  cinema,
  blocked,
  showFilm,
  expeditions,
  pack,
  row,
  camera,
  move,
}: Props) {
  const { still } = useDisplay();
  const simple = still && !coverage && !voyages;
  const [picked, pick] = useState(() =>
    biomes.reduce((a, b) =>
      Math.hypot(a.lat - camera.lat, wrap(a.lon - camera.lon)) <
      Math.hypot(b.lat - camera.lat, wrap(b.lon - camera.lon))
        ? a
        : b,
    ),
  );
  const [flying, fly] = useState(false);
  useEffect(() => {
    if (!expeditions && !home) return;
    const destination = home?.id === "reef" ? orbit : (home ?? picked);
    if (
      home &&
      camera.zoom === 0 &&
      camera.lat === destination.lat &&
      camera.lon === destination.lon
    ) {
      fly(false);
      return;
    }
    const start = camera,
      begin = performance.now();
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0;
    function tick(now: number) {
      const t = simple || media.matches ? 1 : Math.min(1, (now - begin) / 1350);
      const position = crossing(start, destination, t);
      move(home ? { ...position, zoom: 0 } : position);
      fly(t < 1);
      if (t < 1) id = requestAnimationFrame(tick);
    }
    tick(begin);
    return () => cancelAnimationFrame(id);
  }, [picked, expeditions, move, simple, home]);
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof renderer> | undefined>(undefined);
  const [size, resize] = useState({ w: innerWidth, h: innerHeight });
  const [status, set] = useState<"loading" | "ready" | "basic" | "failed">(
    "loading",
  );
  const [meta, assign] = useState<Awaited<ReturnType<typeof openSite>>>();
  const [attempt, retry] = useState(0);
  const [trip, travel] = useState<Trip>();
  useMix(() => ({
    presence: 0.12 + 0.88 * (trip?.progress ?? 0) ** 2,
    depth: 0,
  }));
  const [dragging, drag] = useState(false);
  const fingers = useRef(new Map<number, Point>());
  const tap = useRef<Point | null>(null);
  useEffect(() => {
    if (coverage && camera === orbit) move(evidenceStart);
  }, [coverage, camera, move]);
  const [layers, paint] = useState<Masks>();
  const [failed, fail] = useState(false);
  const [selected, choose] = useState(false);
  const { w, h } = size;
  const view = trip ? flight(trip.start, row, trip.progress) : camera;
  const f = frame(w, h, view.zoom);
  if (home && h <= w) {
    f.x = w * 0.718;
    f.y = h * 0.397;
    f.radius = Math.min(w * 0.265, h * 0.4) * 2 ** view.zoom;
  }
  if (home && h > w) {
    f.x = w * 0.5;
    f.y = h * 0.268;
    f.radius = Math.min(w * 0.44, h * 0.192) * 2 ** view.zoom;
  }
  const bed = bedDepth(pack, row);
  const ready = status === "ready";
  const point = pin(f, view, row);
  const [west, south, east, north] = sites.monterey.bounds;
  const monterey = pin(f, view, {
    lon: (west + east) / 2,
    lat: (south + north) / 2,
  });
  const local = view.zoom > 7;
  const stage =
    trip && trip.progress < 0.35 && trip.start.zoom > 1.8
      ? "Reorienting"
      : local
        ? "Lacaze-Duthiers"
        : view.zoom > 4.6
          ? "Gulf of Lion"
          : view.zoom > 1.8
            ? "Mediterranean"
            : "Earth";
  const basic = status === "basic";
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    set("loading");
    if (simple) travel(undefined);
    const ro = new ResizeObserver(() =>
      resize({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    const controller = new AbortController();
    const signal = controller.signal;
    const lost = () => {
      controller.abort();
      travel(undefined);
      set("basic");
    };
    el.addEventListener("webglcontextlost", lost);
    async function init() {
      if (!el) return;
      let fallback = false;
      try {
        const site = await openSite("world", signal);
        if (signal.aborted) return;
        if (site.meta.synthetic !== pack.synthetic)
          throw Error("Wrong release type");
        assign(site);
        if (simple) {
          set("basic");
          return;
        }
        fallback = true;
        const gpu = renderer(el);
        engine.current = gpu;
        await gpu.load(site.meta.images, pack, signal);
        if (!signal.aborted) set("ready");
      } catch {
        if (!signal.aborted) {
          set(fallback ? "basic" : "failed");
          controller.abort();
        }
      }
    }
    init();
    return () => {
      ro.disconnect();
      controller.abort();
      el.removeEventListener("webglcontextlost", lost);
      engine.current?.dispose();
      engine.current = undefined;
    };
  }, [pack, attempt, simple]);
  useEffect(() => {
    if (!trip?.playing) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0,
      last = performance.now();
    function tick(now: number) {
      const dt = Math.max(0, Math.min(160, now - last));
      last = now;
      if (!document.hidden && !document.querySelector("dialog[open]")) {
        travel((prev) =>
          prev?.playing
            ? { ...prev, progress: Math.min(1, prev.progress + dt / duration) }
            : prev,
        );
      }
      id = requestAnimationFrame(tick);
    }
    function pause() {
      travel((prev) => prev && { ...prev, playing: false });
    }
    motion.addEventListener("change", pause);
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      motion.removeEventListener("change", pause);
    };
  }, [trip?.playing]);
  useEffect(() => {
    if (trip?.playing && trip.progress === 1 && location.hash === "#world")
      location.hash = trip.end;
  }, [trip]);
  const moving = flying || dragging || !!trip?.playing;
  useEffect(() => {
    if (ready && w && h) {
      try {
        engine.current?.draw(
          w,
          h,
          f,
          view,
          moving,
          failed ? undefined : layers,
        );
      } catch (error) {
        if (!layers || failed) throw error;
        fail(true);
      }
    }
  }, [ready, w, h, view, moving, layers, failed]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !ready || trip || expeditions) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      move(
        boundedCamera({
          ...camera,
          zoom: camera.zoom - Math.sign(e.deltaY) * 0.45,
        }),
      );
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [camera, move, ready, trip, expeditions]);
  function start(end: Trip["end"]) {
    if (!ready) {
      location.hash = end;
      return;
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    travel({
      start: camera,
      progress: reduced ? 1 : 0,
      playing: !reduced,
      end,
    });
    requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }));
  }
  function stop() {
    travel(undefined);
    ref.current?.focus({ preventScroll: true });
  }
  function reset() {
    stop();
    choose(false);
    move(coverage ? evidenceStart : orbit);
  }
  function pan(dx: number, dy: number) {
    const unit = 180 / Math.PI / f.radius;
    choose(true);
    move(
      boundedCamera({
        ...camera,
        lon: wrap(
          camera.lon +
            (dx * unit) /
              Math.max(0.15, Math.cos((camera.lat * Math.PI) / 180)),
        ),
        lat: clampLat(camera.lat + dy * unit),
      }),
    );
  }
  function pointer(e: PointerEvent<HTMLCanvasElement>) {
    const prev = fingers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1];
    fingers.current.set(e.pointerId, next);
    if (other) {
      const a = separation(prev, other),
        b = separation(next, other);
      if (a > 0 && b > 0)
        move(
          boundedCamera({ ...camera, zoom: camera.zoom + Math.log2(b / a) }),
        );
    } else {
      if (tap.current && separation(next, tap.current) < 4) return;
      tap.current = null;
      pan(prev.x - next.x, next.y - prev.y);
    }
  }
  function release(e: PointerEvent<HTMLCanvasElement>) {
    if (!fingers.current.delete(e.pointerId)) return;
    if (!fingers.current.size) drag(false);
    if (e.type === "pointerup" && tap.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const p = atPixel(f, camera, e.clientX - rect.left, e.clientY - rect.top);
      if (p) {
        choose(true);
        move(boundedCamera({ ...p, zoom: camera.zoom }));
      }
    }
    tap.current = null;
  }
  const playPause = () =>
    travel((prev) => prev && { ...prev, playing: !prev.playing });
  return (
    <div className={`space ${trip ? "enroute" : ""}`}>
      <canvas
        key={`${attempt}-${simple}`}
        ref={ref}
        className="earthGL"
        aria-label="Earth. Drag or use arrows to rotate. Plus and minus zoom. Tap a location to centre it."
        tabIndex={ready && !expeditions ? 0 : -1}
        aria-hidden={expeditions}
        onPointerDown={(e) => {
          if (!ready || trip || expeditions) return;
          const p = { x: e.clientX, y: e.clientY };
          tap.current = fingers.current.size ? null : p;
          fingers.current.set(e.pointerId, p);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(true);
        }}
        onPointerMove={pointer}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (trip) {
            if (e.key === "Escape") stop();
            if (e.key === " ") {
              e.preventDefault();
              playPause();
            }
            return;
          }
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            pan(
              e.key === "ArrowLeft" ? -40 : e.key === "ArrowRight" ? 40 : 0,
              e.key === "ArrowUp" ? 40 : e.key === "ArrowDown" ? -40 : 0,
            );
          }
          if (["+", "=", "-"].includes(e.key))
            move(
              boundedCamera({
                ...camera,
                zoom: camera.zoom + (e.key === "-" ? -1 : 1),
              }),
            );
          if (e.key === "Home") reset();
        }}
      />
      {basic && meta && (
        <div className="planet">
          <Globe
            asset={meta.meta.images.world}
            center={camera}
            onMove={(p) => move(boundedCamera({ ...p, zoom: 0 }))}
            link={(site) => (site === "lion" ? "#life" : "?explore=monterey")}
          />
        </div>
      )}
      {status !== "ready" && !(simple && basic) && (
        <div
          className="spaceMessage"
          role={status === "loading" ? "status" : "alert"}
        >
          {status === "loading" ? (
            "Mapping the ocean…"
          ) : (
            <>
              {basic
                ? "Detailed flight unavailable · Basic globe"
                : "Globe unavailable"}{" "}
              <button
                type="button"
                onClick={() => {
                  set("loading");
                  retry((n) => n + 1);
                }}
              >
                Retry globe
              </button>
            </>
          )}
        </div>
      )}
      {home ? (
        ready &&
        waters.map((site) => {
          const position = pin(f, view, site.id === "reef" ? row : site);
          if (
            !position ||
            position.left < 22 ||
            position.top < 55 ||
            position.left > w - 22 ||
            position.top > h - 57
          )
            return null;
          const chosen = site === home;
          return (
            <a
              className="earthMarker"
              key={site.id}
              style={position}
              data-selected={chosen}
              href={
                chosen
                  ? still
                    ? `#${site.id}`
                    : `#swim-${site.id}`
                  : `#earth-${site.id}`
              }
              aria-label={
                site.name +
                (chosen ? " · Swim in " : " · Choose ") +
                site.region
              }
            >
              <span>{site.region}</span>
            </a>
          );
        })
      ) : coverage ? (
        <>
          {ready && (
            <span className="coverageAim" style={{ left: f.x, top: f.y }} />
          )}
          {meta && (ready || basic) && (
            <Coverage
              camera={camera}
              move={move}
              paint={paint}
              meta={meta.meta}
              revision={meta.revision}
              failed={failed || basic}
            />
          )}
          {status === "failed" && (
            <a className="coverageExit" href="#world">
              ← Globe
            </a>
          )}
        </>
      ) : voyages ? (
        <Voyages
          key={String(cinema)}
          cinema={cinema}
          pack={pack}
          camera={camera}
          move={move}
          size={size}
          ready={ready}
          blocked={blocked}
          showFilm={showFilm}
        />
      ) : (
        <>
          {!expeditions &&
            ready &&
            point &&
            point.left > 0 &&
            point.top > 0 &&
            point.left < w &&
            point.top < h && (
              <div className="destination" style={point}>
                {trip ? (
                  <span className="arrival">
                    {local ? `Coral · ${row.depth} m` : "Gulf of Lion"}
                  </span>
                ) : (
                  <button type="button" onClick={() => start("#life")}>
                    Gulf of Lion
                  </button>
                )}
              </div>
            )}
          {!expeditions &&
            ready &&
            !trip &&
            monterey &&
            monterey.left > 62 &&
            monterey.left < w - 62 &&
            monterey.top > 110 &&
            monterey.top < h - 85 && (
              <div className="destination" style={monterey}>
                <a href={`?explore=monterey&snapshot=${meta?.revision}`}>
                  Monterey Bay
                </a>
              </div>
            )}
          {!expeditions && ready && !trip && (
            <>
              <div className="orbitTools">
                <a
                  href="#coverage"
                  aria-label="Explore global evidence"
                  title="Ocean evidence"
                >
                  <Layers />
                </a>
                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={view.zoom >= zoomLimit(view)}
                  onClick={() =>
                    move(boundedCamera({ ...camera, zoom: camera.zoom + 1 }))
                  }
                >
                  <Plus />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={!view.zoom}
                  onClick={() =>
                    move(boundedCamera({ ...camera, zoom: camera.zoom - 1 }))
                  }
                >
                  <Minus />
                </button>
                <button type="button" aria-label="Reset globe" onClick={reset}>
                  <RotateCcw />
                </button>
              </div>
              {selected && (
                <span className="aimPoint" style={{ left: f.x, top: f.y }}>
                  +
                </span>
              )}
              <div className="orbitFoot">
                <span>{formatPoint(camera)} · GEBCO</span>
                <a
                  href={`?explore=world&snapshot=${meta?.revision}&layer=Terrain&at=${camera.lat.toFixed(6)},${camera.lon.toFixed(6)}`}
                >
                  <LocateFixed />
                  Inspect terrain
                </a>
              </div>
            </>
          )}
          {expeditions ? (
            <>
              {ready && !flying && (
                <div
                  className="destination ecoPin"
                  style={{ left: f.x, top: f.y }}
                >
                  <a href={`#${picked.id}`}>
                    {picked.region} <ArrowDown />
                  </a>
                </div>
              )}
              <div className="passport">
                <a href="#world">
                  <Globe2 />
                  Back to globe
                </a>
                <h1 tabIndex={-1}>Ocean ecosystems</h1>
                <div className="passList">
                  {biomes.map((b, i) => {
                    const Icon = [Fish, TreePine, Snowflake, Flame, Sparkles][
                      i
                    ];
                    return (
                      <button
                        type="button"
                        key={b.id}
                        aria-pressed={picked === b}
                        onClick={() => pick(b)}
                      >
                        <Icon style={{ color: b.accent }} />
                        <span>
                          {b.name}
                          <small>{b.region}</small>
                        </span>
                        <ChevronRight />
                      </button>
                    );
                  })}
                </div>
                <a href={`#${picked.id}`} className="mint">
                  Dive in · {picked.region} <ArrowDown />
                </a>
                <small>{formatPoint(picked)} · Illustrated habitats</small>
              </div>
            </>
          ) : trip ? (
            <div className="routePanel">
              <h1 className="sr">Flight to Lacaze-Duthiers Canyon</h1>
              <div className="overline" aria-live="polite">
                GEBCO · {stage}
              </div>
              <div className="playRow">
                <button
                  type="button"
                  aria-label={trip.playing ? "Pause flight" : "Resume flight"}
                  onClick={playPause}
                >
                  {trip.playing ? <Pause /> : <Play />}
                </button>
                <input
                  aria-label="Flight progress"
                  type="range"
                  min="0"
                  max="1000"
                  value={Math.round(trip.progress * 1000)}
                  onChange={(e) =>
                    travel({
                      ...trip,
                      playing: false,
                      progress: +e.target.value / 1000,
                    })
                  }
                />
                <a href={trip.end} aria-label="Skip flight">
                  <SkipForward />
                </a>
              </div>
              <div className="routeStops">
                {[
                  ["Earth", 0],
                  ["Sea", 0.45],
                  ["Gulf", 0.62],
                  ["Canyon", 1],
                ].map(([label, t]) => (
                  <button
                    type="button"
                    key={label}
                    onClick={() =>
                      travel({
                        ...trip,
                        start: orbit,
                        playing: false,
                        progress: Number(t),
                      })
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={stop}>
                Cancel flight
              </button>
              <a href={trip.end === "#floor" ? "#floor" : "#depth"}>
                {trip.end === "#floor" ? "Descend" : "Dive here"} <ArrowDown />
              </a>
            </div>
          ) : (
            <div className="story">
              <a className="allSeas" href="#ecosystems">
                <Globe2 />
                Ocean ecosystems <ChevronRight />
              </a>
              <a className="allSeas atlasEntry" href="#voyages">
                Expedition atlas <ChevronRight />
              </a>
              <h1 tabIndex={-1}>Gulf of Lion</h1>
              <p>
                {bed && row.depth && bed > row.depth
                  ? `Visit a coral sighting at ${row.depth} m, then follow the terrain down to the mapped seabed at ${bed} m.`
                  : `Follow a coral survey from space to ${row.depth} metres below the surface.`}
              </p>
              {ready ? (
                <>
                  <button
                    className="mint"
                    type="button"
                    onClick={() => start("#life")}
                  >
                    Fly to canyon <ArrowUpRight />
                  </button>
                  <button
                    type="button"
                    className="fullTrip"
                    onClick={() => start("#floor")}
                  >
                    Full descent <ArrowDown />
                  </button>
                </>
              ) : (
                status !== "loading" && (
                  <a className="mint" href="#life">
                    Fly to canyon <ArrowUpRight />
                  </a>
                )
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
