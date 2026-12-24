import { SwimView, Quiet } from "./SwimFirst";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Flashlight,
  RotateCcw,
  Navigation,
  Pause,
  Play,
  Scan,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  Swim,
  type Direction,
  type Site,
} from "../../../../packages/science/swim";
import "./swim.css";

export type SwimSession = {
  pose: Swim;
  target: Site;
  update: () => void;
};
type Stop = {
  kind: Site;
  depth: string;
  name: string;
  date: string;
  href: string;
};
const movement = [
  ["w", "Forward", ArrowUp],
  ["a", "Left", ArrowLeft],
  ["s", "Back", ArrowDown],
  ["d", "Right", ArrowRight],
  ["e", "Rise", ChevronsUp],
  ["q", "Dive", ChevronsDown],
] as const;

export function SwimControls({
  read,
  surveyDepth,
  moments,
  session,
  changeZone,
  stops,
  names,
  exit,
  inspect,
  torch,
  shine,
  paused,
  pause,
  found,
  record,
  synthetic,
  unavailable,
  canvas,
}: {
  read?: () => void;
  surveyDepth: number | null;
  moments: React.ReactNode;
  session: SwimSession;
  changeZone?: () => void;
  stops: Stop[];
  names: Record<Site, string>;
  exit: () => void;
  inspect: (k: Site) => void;
  torch: boolean;
  shine: () => void;
  paused: boolean;
  pause: () => void;
  found: Site[];
  record: (k: Site) => void;
  synthetic: boolean;
  unavailable: boolean;
  canvas: HTMLCanvasElement | null;
}) {
  const [tools, expand] = useState(false);
  const [depth, measure] = useState(surveyDepth);
  const pointer = useRef<HTMLSpanElement>(null);
  const [near, approach] = useState<Site | null>(null);
  const [guiding, guide] = useState(false);
  const [target, setTarget] = useState<Site>(session.target);
  const stop = guiding ? undefined : stops.find((s) => s.kind === near);
  const pose = session.pose;
  const start = stops[0].kind;
  const complete = found.length === stops.length;
  useEffect(() => {
    const cancel = () => {
      pose.stop();
      guide(false);
    };
    const keydown = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        exit();
        return;
      }
      if (k === "home") {
        e.preventDefault();
        Object.assign(pose, new Swim(start));
        return;
      }
      if (k === "enter" && e.target === canvas && near) {
        inspect(near);
        return;
      }
      if (movement.some(([code]) => code === k)) {
        e.preventDefault();
        if (!e.repeat) {
          pose.guide = null;
          pose.held.add(k as Direction);
          if (paused || pose.held.size === 1) pose.step(0.08, paused);
        }
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        pose.turn(
          e.key === "ArrowLeft" ? -0.12 : e.key === "ArrowRight" ? 0.12 : 0,
          e.key === "ArrowUp" ? 0.1 : e.key === "ArrowDown" ? -0.1 : 0,
        );
      }
    };
    const keyup = (e: KeyboardEvent) =>
      pose.held.delete(e.key.toLowerCase() as Direction);
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [pose, canvas, session, exit, near, inspect, start, paused]);
  useEffect(() => {
    canvas?.focus({ preventScroll: true });
    return () => session.pose.stop();
  }, [canvas, session]);
  useEffect(() => {
    session.update = () => {
      if (read && surveyDepth !== null) {
        const d = pose.meadow
          ? 6
          : Math.round(Math.max(65, surveyDepth - (pose.y - 2.3) * 12));
        if (d !== depth) measure(d);
      }
      const closest = pose.guide ? null : pose.encounter(stops);
      if (closest !== near) approach(closest);
      if (closest && !found.includes(closest)) record(closest);
      if (Boolean(pose.guide) !== guiding) guide(Boolean(pose.guide));
      const next =
        pose.guide ??
        (!found.includes(session.target) && closest !== session.target
          ? session.target
          : stops.find((s) => !found.includes(s.kind) && s.kind !== closest)
              ?.kind) ??
        start;
      session.target = next;
      if (next !== target) setTarget(next);
      const b = pose.bearing(next);
      if (pointer.current) {
        const angle = Math.atan2(b.horizontal, b.vertical);
        pointer.current.style.transform = `rotate(${angle}rad)`;
        pointer.current.style.opacity =
          Math.abs(b.horizontal) + Math.abs(b.vertical) < 0.12 ? "0" : "1";
      }
    };
    return () => {
      session.update = () => {};
    };
  }, [
    session,
    pose,
    stops,
    found,
    record,
    guiding,
    near,
    target,
    start,
    read,
    depth,
    surveyDepth,
  ]);
  function reset() {
    pose.stop();
    Object.assign(pose, new Swim(start));
    canvas?.focus({ preventScroll: true });
  }
  function follow() {
    pose.stop();
    if (!guiding) pose.guide = target;
    guide(!guiding);
  }
  return (
    <div className="swim">
      <h1 className="swimTitle">Free swim</h1>
      {read && !tools ? (
        <SwimView
          lit={torch}
          shine={shine}
          read={read}
          depth={depth ?? undefined}
          label={
            stop
              ? synthetic
                ? "Practice observation"
                : names[stop.kind]
              : "About this scene"
          }
          guide={follow}
          action={guiding ? "Stop" : stop ? "Next signal" : "Guide me"}
          tools={() => expand(true)}
        />
      ) : (
        <>
          <div className="swimBar">
            {read ? (
              <Quiet close={() => expand(false)} />
            ) : (
              <button type="button" onClick={exit}>
                <ArrowLeft />
                Encounters
              </button>
            )}
            <div>
              {moments}
              <button
                type="button"
                title="Dive light"
                aria-label="Dive light"
                aria-pressed={torch}
                onClick={shine}
              >
                <Flashlight />
              </button>
              <button
                type="button"
                aria-label={paused ? "Resume motion" : "Pause motion"}
                onClick={pause}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                title="Return to start"
                aria-label="Return to start"
                onClick={reset}
              >
                <RotateCcw />
              </button>
            </div>
          </div>
          <div
            className="swimAim"
            data-seeking={!stop && !guiding}
            data-paused={paused}
            aria-hidden="true"
          >
            <span ref={pointer} hidden={!!stop || guiding}>
              <ArrowUp />
            </span>
          </div>
          <div className="swimInfo">
            <div aria-live="polite">
              <small>
                {found.length} / {stops.length} discovered ·{" "}
                {unavailable
                  ? "Guide unavailable"
                  : complete
                    ? "Route complete"
                    : "Gulf of Lion"}
              </small>
              <strong>
                {stop
                  ? names[stop.kind]
                  : guiding
                    ? "Following signal"
                    : complete
                      ? "Explore freely"
                      : "Follow the signal"}
              </strong>
              {stop ? (
                <div>
                  {synthetic
                    ? "Demo"
                    : stop.kind === "coral"
                      ? "Coral survey"
                      : "OBIS"}{" "}
                  · {stop.date} · {stop.depth} m
                </div>
              ) : (
                <div>
                  Drag to look · Hold arrows to swim{" "}
                  <span>· WASD · E / Q to rise or dive</span>
                </div>
              )}
            </div>
            <div className="swimActions">
              {stop && !guiding && (
                <button
                  type="button"
                  className="mint"
                  onClick={() => inspect(stop.kind)}
                >
                  <Scan />
                  Inspect
                </button>
              )}
              {(!stop || !complete || guiding) && (
                <button
                  type="button"
                  className={stop ? "" : "mint"}
                  onClick={follow}
                >
                  <Navigation />
                  {guiding
                    ? "Stop"
                    : stop
                      ? "Next signal"
                      : complete
                        ? pose.meadow
                          ? "Find start"
                          : "Find coral"
                        : "Guide me"}
                </button>
              )}
              {complete && stop && changeZone && (
                <button type="button" onClick={changeZone}>
                  {pose.meadow ? "Canyon" : "Meadow"}
                </button>
              )}
              {stop && <a href={stop.href}>View record</a>}
            </div>
          </div>
        </>
      )}
      <SwimPad
        press={(code, seconds) => {
          pose.guide = null;
          pose.held.add(code);
          if (paused || pose.held.size === 1) pose.step(seconds, paused);
        }}
        release={(code) => pose.held.delete(code)}
      />
      {(!read || tools) && (
        <div className="swimNote">Illustrated route · Separate sightings</div>
      )}
    </div>
  );
}

export function SwimPad({
  press,
  release,
}: {
  press: (code: Direction, seconds: number) => void;
  release: (code: Direction) => void;
}) {
  return (
    <div className="swimPad">
      {movement.map(([code, label, Icon]) => (
        <button
          type="button"
          key={code}
          aria-label={label}
          title={`${label} (${code.toUpperCase()})`}
          className={`pad-${code}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            press(code, 0.09);
          }}
          onPointerUp={() => release(code)}
          onLostPointerCapture={() => release(code)}
          onClick={(e) => {
            if (e.detail === 0) {
              press(code, 0.22);
              release(code);
            }
          }}
        >
          <Icon />
          {code === "q" || code === "e" ? label : null}
        </button>
      ))}
    </div>
  );
}
