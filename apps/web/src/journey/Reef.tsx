import { pointLight } from "./torch";
import type { Visit } from "./SwimFirst";
import { graphics, Still, useDisplay } from "./Stills";
import { FirstDive, type Step } from "./FirstDive";
import { Science } from "./Science";
import {
  surveyNote,
  speciesNote,
  illustration,
  storyNote,
} from "../../../../packages/science/evidence";
import type { Diary } from "./diary";
import type { Shutter } from "./album";
import { moments as events } from "../../../../packages/science/moments";
import { Moments } from "./Moments";
import type { Moment } from "../../../../packages/science/moments";
import { useMix } from "./Sound";
import { Swim, sites, inMeadow } from "../../../../packages/science/swim";
import { SwimControls, type SwimSession } from "./SwimControls";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ArrowLeft,
  ArrowUpRight,
  Flashlight,
  Minus,
  Plus,
  Pause,
  Play,
  RotateCcw,
  Scan,
  Waves,
  Check,
} from "lucide-react";
import type { Row } from "../../../../packages/contracts";
import { encounters } from "../../../../packages/science/encounters";
import type { Release } from "../notebook/capture";
import { openSite } from "../life/load";
import type { Animal, canyon } from "./canyon";
import "./reef.css";

const names = {
  coral: "Cold-water coral",
  hake: "European hake",
  squid: "European squid",
  salema: "Salema",
  wrasse: "Rainbow wrasse",
  grass: "Neptune grass",
};
const detail = {
  coral: "Look for tiny cups along the branches.",
  hake: "Trace the dark line from head to tail.",
  squid: "Look for flecks of colour on the mantle.",
  salema: "Watch the shoal turn behind the golden stripes.",
  wrasse: "Follow the orange band as the fish turns.",
  grass: "Watch the current bend the blades.",
};
const labels = {
  coral: "Coral",
  hake: "Hake",
  squid: "Squid",
  salema: "Salema",
  wrasse: "Wrasse",
  grass: "Grass",
};
const defaults = { yaw: 0, pitch: 0.12, zoom: 1 };
const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
export function Reef({
  visit,
  first,
  openLog,
  guide,
  pack,
  row,
  diary,
  shutter,
}: {
  visit?: Visit;
  first: boolean;
  openLog: (finish: () => void) => boolean;
  pack: Release;
  row: Row;
  guide: (kind: string) => void;
  diary: Diary;
  shutter: Shutter;
}) {
  const direct = !!visit;
  const [step, advance] = useState<Step>("look");
  const science = useRef<() => void>(null);
  useEffect(() => {
    if (!first) return;
    advance("look");
    setSwim(null);
    resume.current = null;
    pick("coral");
    shine(true);
    resetCamera();
  }, [first]);
  const [swim, setSwim] = useState<SwimSession | null>(null);
  const resume = useRef<SwimSession | null>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof canyon> | null>(null);
  const [extra, setExtra] = useState<ReturnType<typeof encounters>>([]);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  const { still, setMode } = useDisplay();
  const [status, setStatus] = useState<
    "loading" | "ready" | "failed" | "still"
  >("loading");
  const [version, reset] = useState(0);
  const [kind, pick] = useState<Animal>("coral");
  const [found, save] = useState<Animal[]>([]);
  const [close, inspect] = useState(false);
  const [paused, pause] = useState(
    () =>
      !!visit?.paused || matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [activeMoment, activate] = useState<Moment>();
  const [seen, remember] = useState<Moment[]>([]);
  const [torch, shine] = useState(visit?.light ?? true);
  useEffect(() => {
    if (visit && swim) {
      visit.light = torch;
      visit.paused = paused;
      visit.canyon = swim.pose;
    }
  }, [visit, swim, torch, paused]);
  const shallow = inMeadow(kind);
  const sound = useMix(() => {
    const pose = swim?.pose;
    const y = pose?.y ?? sites[kind].y + 0.75;
    return {
      depth: shallow ? 6 : Math.max(65, (row.depth ?? 258) - (y - 2.3) * 12),
      meadow: shallow,
      dark: !torch,
      pan: Math.sin(pose?.yaw ?? 0),
      motion: pose?.held.size || pose?.guide ? 0.75 : 0,
    };
  });
  function light() {
    sound.cue("lamp");
    shine(!torch);
  }
  useEffect(() => {
    if (found.length) sound.cue("find");
  }, [found, sound]);
  const sparkle = extra.find((r) => r.kind === "sparkle");
  const all = [
    {
      kind: "coral" as const,
      depth: String(row.depth),
      name: pack.synthetic ? "Practice observation" : "Madrepora oculata",
      date: row.date,
      href: "#evidence",
      count: 1,
    },
    ...extra.flatMap((r) =>
      r.kind === "sparkle" ? [] : [{ ...r, kind: r.kind }],
    ),
  ];
  const list = all.filter((r) => inMeadow(r.kind) === shallow);
  const other = all.find((r) => inMeadow(r.kind) !== shallow);
  const surprise =
    shallow &&
    status === "ready" &&
    sparkle &&
    (torch ? (
      <span>Try switching off the dive light</span>
    ) : (
      <a href={sparkle.href}>
        Sea sparkle · {sparkle.depth} m <ArrowUpRight />
      </a>
    ));
  function noteFor(k: Animal) {
    const e = extra.find((r) => r.kind === k);
    return k === "coral"
      ? surveyNote(row, pack, names.coral)
      : e
        ? speciesNote(e, pack.synthetic)
        : illustration(names[k], "This animal is animated.");
  }
  function sceneNote() {
    if (activeMoment) return storyNote(events[activeMoment].name, "moment");
    if (swim) {
      const k = swim.pose.guide ? null : swim.pose.encounter(list);
      return k
        ? noteFor(k)
        : illustration(
            "Free swim",
            "The terrain and guide are animated. Approach an encounter to inspect its evidence.",
          );
    }
    if (shallow && !torch && sparkle)
      return speciesNote(sparkle, pack.synthetic);
    return noteFor(kind);
  }
  const latestNote = useRef(sceneNote);
  useEffect(() => {
    latestNote.current = sceneNote;
  });
  const current = list.find((r) => r.kind === kind) ?? all[0];
  useEffect(() => {
    let active = true;
    setError(false);
    openSite("lion")
      .then(({ meta, revision, region }) => {
        if (!active) return;
        if (!region || meta.synthetic !== pack.synthetic) throw Error();
        setExtra(encounters(region, revision));
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [pack, attempt]);
  useEffect(() => {
    if (still) {
      setSwim(null);
      resume.current = null;
      inspect(false);
      activate(undefined);
      shine(true);
      setStatus("still");
      return;
    }
    const canvas = ref.current;
    if (!canvas) return;
    if (!graphics(canvas)) {
      setMode("fallback");
      return;
    }
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let active = true;
    const stop = () => {
      pause(true);
      if (engine.current) engine.current.state.reduced = media.matches;
    };
    function fail() {
      shutter.current = null;
      engine.current?.dispose();
      engine.current = null;
      if (active) {
        activate(undefined);
        inspect(false);
        setSwim(null);
        setStatus("failed");
      }
    }
    media.addEventListener("change", stop);
    canvas.addEventListener("webglcontextlost", fail);
    setStatus("loading");
    import("./canyon")
      .then(({ canyon }) => {
        if (!active || !marker.current) return;
        engine.current = canyon(
          canvas,
          pack,
          row,
          marker.current,
          (kind, preview) => {
            if (!active) return;
            activate(kind);
            if (kind)
              diary.record({
                kind: preview ? "preview" : "moment",
                label: events[kind].name,
                evidence: storyNote(events[kind].name, "moment"),
              });
            if (kind && !preview)
              remember((old) => (old.includes(kind) ? old : [...old, kind]));
          },
        );
        const camera = engine.current;
        shutter.current = () => ({
          ...camera.capture(),
          evidence: latestNote.current(),
          subject: camera.state.swim ? undefined : names[camera.state.kind],
        });
        engine.current.state.reduced = media.matches;
        setStatus("ready");
      })
      .catch(fail);
    return () => {
      active = false;
      shutter.current = null;
      canvas.removeEventListener("webglcontextlost", fail);
      media.removeEventListener("change", stop);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [pack, row, version, shutter, diary, still, setMode]);
  useEffect(() => {
    const c = engine.current;
    if (!c) return;
    Object.assign(c.state, {
      swim,
      kind,
      paused,
      torch,
      inspecting: first || close,
      guided: first,
      available: new Set(extra.map((r) => r.kind)),
      sparkle: !!sparkle,
    });
    c.refresh();
  }, [kind, paused, torch, status, extra, swim, sparkle, close, first]);
  function move(dx = 0, dy = 0, z = 1) {
    const s = engine.current?.state;
    if (!s) return;
    if (swim) {
      if (dx || dy) swim.pose.turn(-dx, -dy);
      if (z !== 1) {
        const code = z > 1 ? "w" : "s";
        swim.pose.guide = null;
        swim.pose.held.add(code);
        swim.pose.step(Math.min(0.3, Math.abs(Math.log(z))), true);
        swim.pose.held.delete(code);
      }
      return;
    }
    s.yaw = clamp(s.yaw + dx, -1.34, 1.34);
    s.pitch = clamp(s.pitch + dy, kind === "coral" ? -0.06 : -0.58, 0.78);
    s.zoom = clamp(s.zoom * z, 0.82, 1.82);
    if (s.paused) engine.current?.refresh();
  }
  function resetCamera() {
    if (engine.current) {
      Object.assign(engine.current.state, defaults);
      engine.current.refresh();
    }
    inspect(false);
  }
  function discover() {
    if (first && step === "look") {
      advance("science");
      if (illustrated)
        diary.record({
          kind: "discovery",
          label: pack.synthetic ? "Practice observation" : names.coral,
          evidence: noteFor("coral"),
        });
    }
    if (close) {
      resetCamera();
      return;
    }
    if (!found.includes(kind)) save([...found, kind]);
    inspect(true);
    if (engine.current)
      Object.assign(engine.current.state, {
        ...defaults,
        zoom: kind === "coral" ? 1.43 : 1.24,
      });
  }
  function leaveSwim(k: Animal = kind, detail = false) {
    swim?.pose.stop();
    resume.current = detail ? swim : null;
    setSwim(null);
    pick(k);
    resetCamera();
    if (detail && engine.current) {
      inspect(true);
      Object.assign(engine.current.state, {
        zoom: k === "coral" ? 1.43 : 1.24,
      });
    }
    ref.current?.focus({ preventScroll: true });
  }
  const touches = useRef(new Map<number, [number, number]>());
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    distance: number;
  } | null>(null);
  const ready = !still && status === "ready";
  const illustrated = still || status === "failed";
  useEffect(() => {
    if (!direct || !ready) return;
    const pose = visit?.canyon ?? new Swim("coral");
    if (!visit?.canyon) pose.z = 5.8;
    pick(pose.meadow ? "salema" : "coral");
    inspect(false);
    setSwim({ pose, target: "coral", update: () => {} });
  }, [direct, ready, visit]);
  function readWater() {
    science.current?.();
  }
  useEffect(() => {
    if (illustrated)
      diary.record({
        kind: "place",
        label: shallow ? "Seagrass meadow" : "Lacaze-Duthiers Canyon",
        evidence: illustration(
          shallow ? "Seagrass meadow" : "Lacaze-Duthiers Canyon",
          "The layout combines separate records in one illustrated scene.",
        ),
      });
  }, [illustrated, diary, shallow]);
  useEffect(() => {
    if (!ready) return;
    diary.record({
      kind: "place",
      evidence: illustration(
        shallow ? "Seagrass meadow" : "Lacaze-Duthiers Canyon",
        "The layout combines separate records in one illustrated scene.",
      ),
      label: shallow ? "Seagrass meadow" : "Lacaze-Duthiers Canyon",
    });
    if (shallow && sparkle && !torch && !pack.synthetic)
      diary.record({
        kind: "discovery",
        label: "Sea sparkle",
        evidence: speciesNote(sparkle, pack.synthetic),
      });
    if (swim)
      diary.record({
        kind: "swim",
        label: "Free swim",
        evidence: illustration(
          "Free swim",
          "The route and guide are animated.",
        ),
      });
    for (const k of found)
      diary.record({
        kind: "discovery",
        evidence: noteFor(k),
        label: pack.synthetic ? "Practice observation" : names[k],
      });
  }, [diary, ready, shallow, swim, found, pack.synthetic, sparkle, torch]);
  const moments = ready && (
    <Moments
      active={activeMoment}
      seen={seen}
      paused={paused}
      preview={(kind) => {
        if (close) resetCamera();
        engine.current?.preview(kind);
      }}
    />
  );
  return (
    <>
      <Science
        diary={visit?.diary}
        swimming={direct && !!swim}
        launch={science}
        onReturn={() => {
          if (first && step === "science") advance("journal");
        }}
        read={first ? () => noteFor("coral") : sceneNote}
      />
      {illustrated && (
        <Still name={kind === "coral" ? "branch" : kind} label={names[kind]} />
      )}
      {!still && (
        <canvas
          hidden={status === "failed"}
          key={version}
          ref={ref}
          className="reefCanvas"
          aria-label={
            swim
              ? "Free swim. WASD to move, E to rise, Q to dive, arrows to turn, Home to reset, Escape to exit."
              : "Underwater illustration. Drag or use arrow keys to rotate, plus and minus to zoom, Enter to inspect."
          }
          tabIndex={ready ? 0 : -1}
          onPointerDown={(e) => {
            if (direct && swim && e.isPrimary) pointLight(e);
            if (!ready) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            touches.current.set(e.pointerId, [e.clientX, e.clientY]);
            if (touches.current.size > 1) {
              drag.current = null;
              return;
            }
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              distance: 0,
            };
          }}
          onPointerMove={(e) => {
            if (direct && swim && e.isPrimary) pointLight(e);
            const points = touches.current;
            if (points.size === 2 && points.has(e.pointerId)) {
              const distance = () => {
                const [a, b] = Array.from(points.values());
                return Math.hypot(a[0] - b[0], a[1] - b[1]);
              };
              const before = distance();
              points.set(e.pointerId, [e.clientX, e.clientY]);
              if (before > 2) move(0, 0, distance() / before);
              return;
            }
            if (points.has(e.pointerId))
              points.set(e.pointerId, [e.clientX, e.clientY]);
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = e.clientX - d.x,
              dy = e.clientY - d.y;
            d.distance += Math.hypot(dx, dy);
            d.x = e.clientX;
            d.y = e.clientY;
            move(-dx * 0.005, dy * 0.004);
          }}
          onLostPointerCapture={(e) => {
            touches.current.delete(e.pointerId);
            drag.current = null;
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            if (!swim && d && e.pointerId === d.id && d.distance < 6)
              discover();
          }}
          onWheel={(e) => move(0, 0, Math.exp(-e.deltaY * 0.001))}
          onKeyDown={(e) => {
            if (swim) return;
            switch (e.key) {
              case "ArrowLeft":
                move(-0.15);
                break;
              case "ArrowRight":
                move(0.15);
                break;
              case "ArrowUp":
                move(0, 0.1);
                break;
              case "ArrowDown":
                move(0, -0.1);
                break;
              case "+":
              case "=":
                move(0, 0, 1.12);
                break;
              case "-":
                move(0, 0, 1 / 1.12);
                break;
              case "Enter":
                discover();
                break;
              case "Home":
              case "Escape":
                resetCamera();
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
        />
      )}
      <span
        className="reefMarker"
        ref={marker}
        hidden={!!swim || !ready || !close}
      >
        <span>
          {
            {
              coral: "Coral cup",
              squid: "Mantle",
              hake: "Lateral line",
              salema: "Gold stripes",
              wrasse: "Orange band",
              grass: "Grass blade",
            }[kind]
          }
        </span>
      </span>
      {surprise && <div className="sparkleHint">{surprise}</div>}
      {first ? (
        <FirstDive
          step={step}
          ready={ready || illustrated}
          still={illustrated}
          depth={row.depth}
          date={row.date}
          synthetic={pack.synthetic}
          inspect={discover}
          read={() => science.current?.()}
          log={() => openLog(() => advance("done"))}
          warning={diary.warning}
        />
      ) : swim ? (
        <SwimControls
          read={direct ? readWater : undefined}
          surveyDepth={row.depth}
          moments={moments}
          session={swim}
          changeZone={
            other
              ? () => {
                  swim.pose.stop();
                  resume.current = null;
                  pick(other.kind);
                  shine(true);
                  setSwim({
                    pose: new Swim(other.kind),
                    target: other.kind,
                    update: () => {},
                  });
                }
              : undefined
          }
          canvas={ref.current}
          stops={list}
          names={names}
          torch={torch}
          shine={light}
          paused={paused}
          pause={() => pause(!paused)}
          found={found.filter((k) => inMeadow(k) === shallow)}
          synthetic={pack.synthetic}
          unavailable={error}
          record={(k) =>
            save((prev) => (prev.includes(k) ? prev : [...prev, k]))
          }
          exit={() => {
            if (direct) location.hash = "earth-reef";
            else leaveSwim();
          }}
          inspect={(k) => (direct ? readWater() : leaveSwim(k, true))}
        />
      ) : (
        <>
          <div className="reefShade" />
          {ready && (
            <button
              type="button"
              className="swimEntry"
              onClick={() => {
                inspect(false);
                setSwim(
                  resume.current ?? {
                    pose: new Swim(kind),
                    target: kind,
                    update: () => {},
                  },
                );
              }}
            >
              <Waves />
              {resume.current ? "Resume swim" : "Free swim"}
            </button>
          )}
          {moments}
          <a className="reefBack" href="#life">
            <ArrowLeft />
            Life
          </a>
          <div className="reefCopy">
            <div aria-live="polite">
              <div className="overline">Gulf of Lion · {current.depth} m</div>
              <h1 tabIndex={-1}>{names[kind]}</h1>
              <button
                type="button"
                className="ecoLink"
                aria-label={`Open encyclopedia · ${current.name}`}
                onClick={() => guide(kind)}
              >
                <em>{current.name}</em>
                <BookOpen />
              </button>
              {close || illustrated ? (
                <p>
                  {pack.synthetic
                    ? "Demo"
                    : kind === "coral"
                      ? "Coral survey"
                      : "OBIS"}{" "}
                  · {current.date}
                  {kind !== "coral" && (
                    <>· 1 of {current.count} regional records</>
                  )}
                </p>
              ) : (
                <p>
                  {ready && !paused && kind === "squid"
                    ? torch
                      ? "Switch off the light and hold still."
                      : "Try turning the light back on."
                    : ready && !paused && kind === "wrasse"
                      ? "Hold still and watch it turn towards you."
                      : detail[kind]}
                </p>
              )}
            </div>
            {ready ? (
              <button type="button" className="mint" onClick={discover}>
                <Scan />
                {close ? "Full view" : "Look closer"}
              </button>
            ) : still ? (
              <small>Still mode · Illustration</small>
            ) : status === "failed" ? (
              <div role="alert">
                3D unavailable.{" "}
                <button type="button" onClick={() => reset(version + 1)}>
                  Retry 3D
                </button>
              </div>
            ) : (
              <p>Entering the water…</p>
            )}
            <a href={current.href} className="reefSource">
              View record <ArrowUpRight />
            </a>
          </div>
          {ready && (
            <div className="reefTools">
              <button
                type="button"
                aria-label="Dive light"
                title="Dive light"
                aria-pressed={torch}
                onClick={light}
              >
                <Flashlight />
              </button>
              <button
                type="button"
                aria-label={paused ? "Resume motion" : "Pause motion"}
                title={paused ? "Resume motion" : "Pause motion"}
                onClick={() => pause(!paused)}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                title="Zoom in"
                onClick={() => move(0, 0, 1.16)}
              >
                <Plus />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                title="Zoom out"
                onClick={() => move(0, 0, 1 / 1.16)}
              >
                <Minus />
              </button>
              <button
                type="button"
                aria-label="Reset camera"
                title="Reset camera"
                onClick={resetCamera}
              >
                <RotateCcw />
              </button>
            </div>
          )}
          <div className="reefFoot">
            {error ? (
              <div role="alert">
                Guide unavailable.{" "}
                <button type="button" onClick={() => retry(attempt + 1)}>
                  Retry guide
                </button>
              </div>
            ) : (
              ready && <span>Drag to rotate · Tap to inspect</span>
            )}
            <div className="reefStops">
              {other && (
                <button
                  type="button"
                  className="zoneChange"
                  onClick={() => {
                    resume.current = null;
                    pick(other.kind);
                    resetCamera();
                    shine(true);
                  }}
                >
                  {shallow ? "Canyon" : "Meadow"}
                </button>
              )}
              {list.map(({ kind: k }) => (
                <button
                  type="button"
                  aria-pressed={kind === k}
                  key={k}
                  onClick={() => {
                    resume.current = null;
                    pick(k);
                    resetCamera();
                  }}
                >
                  {found.includes(k) && <Check aria-label="Discovered" />}
                  {labels[k]}
                </button>
              ))}
            </div>
            <span>Illustration · Separate sightings</span>
          </div>
        </>
      )}
    </>
  );
}
