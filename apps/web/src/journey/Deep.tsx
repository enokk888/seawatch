import { graphics, Still, useDisplay } from "./Stills";
import { Science } from "./Science";
import { deepNote, illustration } from "../../../../packages/science/evidence";
import type { Diary } from "./diary";
import type { Shutter } from "./album";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpRight,
  Flashlight,
  Pause,
  Play,
  Scan,
  Clapperboard,
} from "lucide-react";
import type { Row } from "../../../../packages/contracts";
import { deepRoute } from "../../../../packages/science/deep";
import type { Release } from "../notebook/capture";
import type { deepScene } from "./canyonDeep";
import { useMix } from "./Sound";
import "./deep.css";

export function Deep({
  film,
  pack,
  row,
  diary,
  shutter,
}: {
  film: () => void;
  pack: Release;
  row: Row;
  diary: Diary;
  shutter: Shutter;
}) {
  const route = useMemo(
    () => deepRoute(pack, row, pack.revision, pack.synthetic),
    [pack, row],
  );
  const transit = useMemo(
    () =>
      illustration(
        "Canyon descent",
        "The camera moves between separate observations. Depths between stops are interpolated.",
      ),
    [],
  );
  const notes = useMemo(
    () => route.map((s) => [deepNote(s, pack, false), deepNote(s, pack, true)]),
    [route, pack],
  );
  const canvas = useRef<HTMLCanvasElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const [version, retry] = useState(0);
  const { still, setMode } = useDisplay();
  const [status, setStatus] = useState("loading");
  const [index, select] = useState(0);
  const [moving, travel] = useState(false);
  const [up, ascend] = useState(false);
  const [found, save] = useState<number[]>([]);
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [wide, widen] = useState(false);
  const control = useRef({
    depth: route[0].depth,
    gap: false,
    index: 0,
    paused,
    wide: false,
    x: 0.67,
    y: 0.46,
    center: true,
  });
  const state = control.current;
  const sound = useMix(() => ({
    depth: status === "ready" ? state.depth : route[index].depth,
    pan: state.x * 2 - 1,
    gap: status === "ready" ? state.gap : route[index].kind === "gap",
  }));
  const readout = useRef<HTMLOutputElement>(null);
  const stop = route[index];
  const end = index === route.length - 1;
  const illustrated = still || status === "failed";
  const revealed = found.includes(index) || illustrated || stop.kind === "gap";
  function go(i: number) {
    if (i < 0 || i >= route.length) return;
    if (state.index === i) {
      state.center = true;
      return;
    }
    state.index = i;
    const phone =
      canvas.current &&
      canvas.current.clientHeight > canvas.current.clientWidth &&
      canvas.current.clientWidth < 720;
    state.center = found.includes(i) || route[i].kind === "gap";
    if (!state.center) {
      state.x = phone ? 0.81 : 0.47;
      state.y = phone ? 0.5 : 0.23;
    }
    ascend(i < index);
    select(i);
    travel(status === "ready" && !state.paused);
  }
  function aim(x: number, y: number) {
    state.x = Math.max(0.02, Math.min(0.98, x));
    state.y = Math.max(0.02, Math.min(0.98, y));
    state.center = false;
  }
  useEffect(() => {
    if (still) {
      travel(false);
      setStatus("still");
      return;
    }
    const el = canvas.current;
    if (!el) return;
    if (!graphics(el)) {
      setMode("fallback");
      return;
    }
    let active = true,
      frame = 0,
      last = 0,
      t = 0,
      position = state.index,
      logged = -1,
      hit = -1;
    const lit = new Set<number>();
    let renderer: ReturnType<typeof deepScene> | undefined;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function reduce() {
      state.paused = true;
      pause(true);
    }
    function cleanup() {
      shutter.current = null;
      cancelAnimationFrame(frame);
      renderer?.dispose();
      renderer = undefined;
    }
    function fail() {
      cleanup();
      if (active) {
        setStatus("failed");
        travel(false);
      }
    }
    media.addEventListener("change", reduce);
    el.addEventListener("webglcontextlost", fail);
    setStatus("loading");
    import("./canyonDeep")
      .then(({ deepScene, targetAt }) => {
        if (!active) return;
        renderer = deepScene(el, route);
        setStatus("ready");
        let previous = "",
          lastDepth = "",
          lastX = NaN,
          lastY = NaN;
        function draw(now: number) {
          if (!active || !renderer || !el) return;
          frame = requestAnimationFrame(draw);
          const dt = Math.min(0.12, (now - last) / 1000);
          last = now;
          if (document.hidden || document.querySelector("dialog[open]")) return;
          const { index: i, paused, wide } = state;
          const anchor = targetAt(
            i,
            el.clientWidth < 720 && el.clientHeight > el.clientWidth,
          );
          if (state.center) {
            state.x = anchor.x;
            state.y = anchor.y;
          }
          const { x, y } = state;
          if (!paused) t += dt;
          const remaining = i - position;
          if (paused || Math.abs(remaining) < 0.01) position = i;
          else
            position +=
              Math.sign(remaining) *
              Math.min(
                Math.abs(remaining),
                dt *
                  Math.min(
                    2.1,
                    0.42 + Math.abs(remaining) * 1.25,
                    Math.max(0.14, Math.abs(remaining) * 3.1),
                  ),
              );
          // Motion always advances the scene. Only compare poses on still frames.
          const key = paused
            ? [position, x, y, t, wide, el.clientWidth, el.clientHeight].join(
                ",",
              )
            : "";
          if (key && previous === key) return;
          previous = key;
          if (cursor.current && (x !== lastX || y !== lastY)) {
            lastX = x;
            lastY = y;
            cursor.current.style.left = `${x * 100}%`;
            cursor.current.style.top = `${y * 100}%`;
          }
          if (readout.current) {
            const low = Math.floor(position),
              high = Math.ceil(position);
            const depth =
              route[low].depth +
              (route[high].depth - route[low].depth) * (position - low);
            state.depth = depth;
            state.gap = position === i && route[i].kind === "gap";
            const text = `${low === high ? depth : Math.round(depth)} m`;
            if (text !== lastDepth) {
              lastDepth = text;
              readout.current.value = text;
            }
          }
          if (position === i) {
            travel(false);
            const distance = Math.hypot(
              (anchor.x - x) * el.clientWidth,
              (anchor.y - y) * el.clientHeight,
            );
            if (
              hit !== i &&
              route[i].row &&
              distance < el.clientHeight * (wide ? 0.24 : 0.126)
            ) {
              hit = i;
              lit.add(i);
              logged = -1;
              sound.cue("find");
              save((old) => (old.includes(i) ? old : [...old, i]));
            }
          }
          renderer.render(position, x, y, t, wide);
          const title =
            position !== i
              ? "Canyon descent"
              : lit.has(i) || route[i].kind === "gap"
                ? route[i].title
                : "Unlit stop";
          const evidence =
            position !== i ? transit : notes[i][Number(lit.has(i))];
          if (position === i && logged !== i) {
            logged = i;
            diary.record({
              kind: "place",
              label: title,
              evidence,
              depth: route[i].depth,
            });
          }
          const snapshot = renderer.capture;
          shutter.current = () => ({
            canvas: snapshot(),
            scene: title,
            evidence,
            light: wide ? "Wide beam" : "Narrow beam",
          });
        }
        frame = requestAnimationFrame(draw);
      })
      .catch(fail);
    return () => {
      active = false;
      cleanup();
      media.removeEventListener("change", reduce);
      el.removeEventListener("webglcontextlost", fail);
    };
  }, [
    notes,
    transit,
    state,
    route,
    version,
    sound,
    shutter,
    diary,
    still,
    setMode,
  ]);
  useEffect(() => {
    if (illustrated)
      diary.record({
        kind: "place",
        label: stop.title,
        depth: stop.depth,
        evidence: notes[index][1],
      });
  }, [illustrated, stop, diary, notes, index]);
  return (
    <>
      <Science
        read={() => (moving ? transit : notes[index][Number(revealed)])}
      />
      {illustrated && <Still name={stop.kind} label={stop.title} />}
      {!still && (
        <canvas
          hidden={status === "failed"}
          className="deepView"
          key={version}
          ref={canvas}
          tabIndex={0}
          aria-label="Exploration light. Move the pointer or use the arrow keys to aim. Enter centres the light."
          onPointerMove={(e) =>
            aim(
              e.clientX / e.currentTarget.clientWidth,
              e.clientY / e.currentTarget.clientHeight,
            )
          }
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            aim(
              e.clientX / e.currentTarget.clientWidth,
              e.clientY / e.currentTarget.clientHeight,
            );
          }}
          onKeyDown={(e) => {
            switch (e.key) {
              case "ArrowUp":
                aim(state.x, state.y - 0.04);
                break;
              case "ArrowDown":
                aim(state.x, state.y + 0.04);
                break;
              case "ArrowLeft":
                aim(state.x - 0.04, state.y);
                break;
              case "ArrowRight":
                aim(state.x + 0.04, state.y);
                break;
              case "Enter":
                state.center = true;
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
        />
      )}
      <div className="deepShade" />
      <span
        className="deepAim"
        aria-hidden="true"
        ref={cursor}
        hidden={status !== "ready"}
      />
      <div className="deepTop">
        <a href="#reef">
          <ArrowLeft />
          Encounters
        </a>
        {!pack.synthetic && (
          <button
            type="button"
            className="mesaEntry"
            aria-label="Watch Atlantic footage from Stetson Mesa South"
            onClick={film}
          >
            <Clapperboard /> <span>Atlantic film</span>
          </button>
        )}
        {status === "ready" && (
          <div>
            <button
              type="button"
              aria-label="Wide beam"
              title="Wide beam"
              aria-pressed={wide}
              onClick={() => {
                sound.cue("lamp");
                state.wide = !wide;
                widen(!wide);
              }}
            >
              <Flashlight />
            </button>
            <button
              type="button"
              aria-label={paused ? "Resume motion" : "Pause motion"}
              title={paused ? "Resume motion" : "Pause motion"}
              onClick={() => {
                state.paused = !paused;
                pause(!paused);
              }}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        )}
      </div>
      <div className="deepStory">
        <div className="overline">
          {moving
            ? "Illustrated descent"
            : stop.kind === "gap"
              ? pack.synthetic
                ? "Synthetic grid"
                : "GEBCO · cell centre"
              : pack.synthetic
                ? "Practice observation"
                : "Lacaze-Duthiers Canyon"}
        </div>
        {/* The renderer owns the readout from the first frame. Clearing a loading
            label on the ready commit can erase that frame while motion is paused. */}
        <output aria-live="off" ref={readout}>
          {illustrated ? `${stop.depth} m` : null}
        </output>
        <div aria-live="polite">
          <h1 tabIndex={-1}>
            {moving
              ? up
                ? "Ascending"
                : "Descending"
              : revealed
                ? stop.title
                : "In the dark"}
          </h1>
          <p>
            {moving
              ? "Passing between separate survey sites."
              : revealed
                ? stop.note
                : "Sweep your light over the canyon wall to find the next record."}
          </p>
          {!moving && revealed && stop.row && (
            <small>
              {stop.row.status === "review" ? "Needs review" : "Coral detected"}{" "}
              · {stop.row.dive} · {stop.row.date}
            </small>
          )}
        </div>
        {status === "failed" && (
          <div role="alert">
            3D unavailable.{" "}
            <button type="button" onClick={() => retry(version + 1)}>
              Retry 3D
            </button>
          </div>
        )}
        <div className="deepActions">
          {moving ? (
            <button
              type="button"
              className="mint"
              onClick={() => {
                state.paused = true;
                pause(true);
              }}
            >
              Skip motion
            </button>
          ) : (
            <>
              {!revealed && (
                <button
                  type="button"
                  className="mint"
                  onClick={() => {
                    state.center = true;
                  }}
                >
                  <Scan />
                  Find signal
                </button>
              )}
              {revealed &&
                (end ? (
                  <a className="mint" href="#unknown">
                    Survey gaps <ArrowUpRight />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="mint"
                    onClick={() => go(index + 1)}
                  >
                    Descend <ArrowDown />
                  </button>
                ))}
              {revealed && (
                <a href={stop.href}>
                  {stop.row ? "View record" : "Check square"} <ArrowUpRight />
                </a>
              )}
            </>
          )}
        </div>
      </div>
      <nav className="deepRail" aria-label="Descent stops">
        {route.map((s, i) => (
          <button
            type="button"
            key={s.depth}
            aria-pressed={index === i}
            className={found.includes(i) ? "seen" : ""}
            aria-label={`Stop ${i + 1}, ${s.depth} m`}
            onClick={() => go(i)}
          >
            <span />
            {s.depth} m
          </button>
        ))}
      </nav>
      <div className="deepCaption">
        {illustrated ? (
          "Still mode · Illustrated route · Separate sites"
        ) : (
          <>
            Illustrated route · Separate sites · {found.length} /{" "}
            {route.filter((r) => r.row).length} found
          </>
        )}
      </div>
    </>
  );
}
