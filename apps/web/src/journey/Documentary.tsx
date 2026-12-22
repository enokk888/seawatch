import { graphics, Still, useDisplay } from "./Stills";
import { drawEarth } from "../life/Globe";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Compass,
  Globe2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  X,
} from "lucide-react";
import type { Row } from "../../../../packages/contracts";
import { biomes } from "../../../../packages/science/biomes";
import { deepRoute } from "../../../../packages/science/deep";
import {
  approach,
  duration,
  frameAt,
  shots,
  span,
} from "../../../../packages/science/documentary";
import {
  habitatNote,
  illustration,
  surveyNote,
} from "../../../../packages/science/evidence";
import { ease } from "../../../../packages/science/orbit";
import { openSite, picture } from "../life/load";
import type { Release } from "../notebook/capture";
import { renderer } from "./planetGL";
import { Water } from "./Water";
import { Science } from "./Science";
import { useMix } from "./Sound";
import dive from "./cinematic.webp";
import "./documentary.css";

type Props = { pack: Release; row: Row };
type Stage = { draw: (t: number) => void; dispose: () => void };
async function prepare(
  canvas: HTMLCanvasElement,
  index: number,
  { pack, row }: Props,
  signal: AbortSignal,
): Promise<Stage | undefined> {
  if (index === 0) {
    const site = await openSite("world", signal);
    if (signal.aborted) return;
    if (site.meta.synthetic !== pack.synthetic)
      throw Error("Wrong release type");
    const globe = renderer(canvas, true);
    try {
      await globe.load(site.meta.images, pack, signal);
    } catch (e) {
      globe.dispose();
      throw e;
    }
    return {
      dispose: globe.dispose,
      draw(t) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight,
          portrait = w <= 700 && h > w;
        const camera = approach(t, biomes[0]);
        const settle = ease(t * 2);
        const ratio = portrait
          ? Math.min(0.443 * w, 0.213 * h)
          : Math.min(0.37 * w, 0.506 * h);
        globe.draw(
          w,
          h,
          {
            x: w * (portrait ? 0.5 : 0.743 - 0.243 * settle),
            y: h * (portrait ? 0.282 + 0.218 * settle : 0.497),
            radius: ratio * 2 ** camera.zoom,
          },
          camera,
          t > 0,
        );
      },
    };
  }
  if (index === 3) {
    const { deepScene, targetAt } = await import("./canyonDeep");
    if (signal.aborted) return;
    const scene = deepScene(
      canvas,
      deepRoute(pack, row, pack.revision, pack.synthetic),
    );
    return {
      dispose: scene.dispose,
      draw(t) {
        const aim = targetAt(
          0,
          canvas.clientWidth < 720 && canvas.clientHeight > canvas.clientWidth,
        );
        scene.render(0, aim.x, aim.y, span * t, false, true);
      },
    };
  }
  const { sea } = await import("./biomeSea");
  if (signal.aborted) return;
  const scene = sea(canvas, biomes[index === 1 ? 0 : index === 4 ? 3 : 4]);
  return {
    dispose: scene.dispose,
    draw(t) {
      scene.render(
        index === 1 ? -2.4 + t * 5.7 : 1.3 + span * t,
        0,
        0.17 * (t - 0.5),
        index === 1 ? -0.22 : 0,
        index === 4 ? 0.84 : 1,
        true,
        undefined,
        canvas.clientWidth > 760 ? 0.36 : 1,
      );
    },
  };
}

function EarthStill({
  pack,
  report,
}: {
  pack: Release;
  report: (state: "ready" | "failed") => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const site = await openSite("world", signal);
      if (site.meta.synthetic !== pack.synthetic) throw Error();
      const image = await picture(site.meta.images.world, signal);
      try {
        if (signal.aborted) return;
        const source = document.createElement("canvas");
        source.width = image.width;
        source.height = image.height;
        const context = source.getContext("2d");
        const target = canvas.current?.getContext("2d");
        if (!context || !target) throw Error();
        context.drawImage(image, 0, 0);
        drawEarth(
          target,
          context.getImageData(0, 0, image.width, image.height),
          760,
          -32,
          28,
        );
        report("ready");
      } finally {
        image.close();
      }
    }
    load().catch(() => {
      if (!signal.aborted) report("failed");
    });
    return () => controller.abort();
  }, [pack, report]);
  return (
    <div className="filmEarth">
      <canvas
        role="img"
        aria-label="Earth · GEBCO relief"
        width={760}
        height={760}
        ref={canvas}
      />
    </div>
  );
}

function SetPiece({
  pack,
  row,
  index,
  progress,
  report,
}: {
  index: number;
  progress: number;
  report: (state: "ready" | "failed") => void;
} & Props) {
  const { still, setMode } = useDisplay();
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef<Stage | undefined>(undefined);
  function paint(value: number) {
    try {
      active.current?.draw(value);
    } catch {
      report("failed");
      active.current?.dispose();
      active.current = undefined;
    }
  }
  const time = useRef(progress);
  useLayoutEffect(() => {
    time.current = progress;
    paint(progress);
  }, [progress]);
  useEffect(() => {
    if (still || index === 2) return;
    const el = ref.current;
    if (!el) return;
    if (!graphics(el, index === 0)) {
      setMode("fallback");
      return;
    }
    const controller = new AbortController();
    const fail = () => {
      controller.abort();
      report("failed");
    };
    el.addEventListener("webglcontextlost", fail);
    const resize = new ResizeObserver(() => paint(time.current));
    resize.observe(el);
    prepare(el, index, { pack, row }, controller.signal)
      .then((result) => {
        if (!result) return;
        if (controller.signal.aborted) {
          result.dispose();
          return;
        }
        active.current = result;
        result.draw(time.current);
        report("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) fail();
      });
    return () => {
      controller.abort();
      resize.disconnect();
      el.removeEventListener("webglcontextlost", fail);
      active.current?.dispose();
      active.current = undefined;
    };
  }, [index, pack, row, report, still, setMode]);
  if (index === 2)
    return (
      <>
        <img
          className="backdrop"
          alt=""
          src={dive}
          onLoad={() => report("ready")}
          onError={() => report("failed")}
        />
        {!still && <Water progress={progress} />}
      </>
    );
  if (still)
    return index === 0 ? (
      <EarthStill pack={pack} report={report} />
    ) : (
      <Still
        name={["", "lagoon0", "", "branch", "vents0", "abyss0"][index]}
        label={shots[index].title}
        report={report}
      />
    );
  return <canvas role="img" aria-label={shots[index].title} ref={ref} />;
}

export function stamp(n: number) {
  return `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
}
export function Documentary({
  pack,
  row,
  bookmark,
  remember,
}: Props & { bookmark?: number; remember: (second?: number) => void }) {
  const { still } = useDisplay();
  const saved = history.state?.documentarySecond ?? bookmark;
  const resume = typeof saved === "number" && saved >= 0 && saved <= duration;
  const [time, seek] = useState(resume ? saved : 0),
    [running, play] = useState(false),
    [started, start] = useState(resume);
  const [status, report] = useState<"loading" | "ready" | "failed">("loading");
  const [revision, retry] = useState(0);
  const control = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    report("loading");
  }, [still]);
  const { index, shot, progress, fade } = frameAt(time);
  const end = time >= duration;
  const depth = row.depth ?? 0;
  useMix(() => ({
    presence: index === 0 ? 0.18 : 1,
    depth: [0, 8, depth * progress, depth, 510, 820][index],
  }));
  function jump(next: number) {
    const target = Math.min(duration, Math.max(0, next));
    if (frameAt(target).index !== index) report("loading");
    seek(target);
    if (target === duration) play(false);
  }
  function toggle() {
    if (!started && status === "failed") {
      start(true);
      jump(span);
      play(true);
      return;
    }
    if (!started || end) {
      jump(0);
      start(true);
      play(true);
    } else play(!running);
  }
  function exit() {
    remember();
    history.replaceState({ ...history.state, documentarySecond: null }, "");
    jump(0);
    start(false);
    play(false);
    control.current?.focus();
  }
  useEffect(() => {
    if (!running || status !== "ready") return;
    let previous = performance.now(),
      id = 0;
    let elapsed = time;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => play(false);
    function schedule() {
      id = still
        ? window.setTimeout(() => tick(performance.now()), 110)
        : requestAnimationFrame(tick);
    }
    function cancel() {
      if (still) clearTimeout(id);
      else cancelAnimationFrame(id);
    }
    function visibility() {
      cancel();
      if (!document.hidden) {
        previous = performance.now();
        schedule();
      }
    }
    function tick(now: number) {
      const delta = now - previous;
      if (delta >= (still ? 100 : 32)) {
        previous = now;
        if (
          !document.hidden &&
          !document.querySelector("dialog[open],:popover-open")
        ) {
          elapsed = Math.min(duration, elapsed + Math.min(0.15, delta / 1000));
          const next = frameAt(elapsed);
          if (next.index !== index) report("loading");
          seek(elapsed);
          if (elapsed === duration) stop();
          if (next.index !== index || elapsed === duration) return;
        }
      }
      schedule();
    }
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", visibility);
    visibility();
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", stop);
    };
  }, [running, status, index, still]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        started &&
        !document.querySelector("dialog[open],:popover-open")
      )
        exit();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function read() {
    if (pack.synthetic)
      return {
        origin: "Practice" as const,
        title: shot.title,
        fact: "Synthetic demonstration.",
        art: "These scenes are illustrated.",
        limit: "No field observations are provided in practice mode.",
      };
    if (index === 3) return surveyNote(row, pack, "Cold-water coral");
    if (index === 2)
      return illustration(
        shot.title,
        "The water and sinking particles are simulated. The destination depth comes from the canyon survey.",
      );
    if (index === 0)
      return {
        ...illustration(
          shot.title,
          "Clouds and lighting are artistic. The flight joins separate regions and survey sites.",
        ),
        fact: "The globe uses GEBCO relief. The colours describe terrain, not biological evidence.",
        source: "GEBCO 2026",
        url: "https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
      };
    return habitatNote(
      biomes[index === 1 ? 0 : index === 4 ? 3 : 4],
      shot.title,
    );
  }
  const narration = [
    "From space, the ocean looks unbroken. Beneath the surface, light divides it into different worlds.",
    "A reef manta moves through the shallows. Its wide fins carry it in search of drifting plankton.",
    "Across the world, in the Mediterranean, we descend toward a coral survey in a submarine canyon.",
    pack.synthetic
      ? "This practice scene illustrates a coral survey."
      : `Here the survey team recorded Madrepora oculata at ${depth} metres. These branches are a reconstruction.`,
    "In the Pacific, hot vent fluid meets cold seawater. Minerals settle out and build chimneys.",
    "On the abyssal plain, a pulse of light breaks the darkness. These drifting forms are imagined.",
  ];
  const label = !started
    ? status === "failed"
      ? "Start at reef"
      : "Watch journey"
    : end
      ? "Replay documentary"
      : running
        ? "Pause documentary"
        : "Resume documentary";
  const failed = status === "failed";
  return (
    <section
      className="oceanCut"
      data-started={started}
      data-shot={index}
      aria-label="Ocean documentary"
    >
      <div
        className="filmImage"
        style={{ opacity: status === "ready" ? (running ? fade : 1) : 0 }}
      >
        <SetPiece
          key={`${index}-${revision}-${still}`}
          index={index}
          progress={progress}
          report={report}
          pack={pack}
          row={row}
        />
      </div>
      <div className="filmShade" />
      {started && <Science read={read} />}
      {failed && (
        <div className="cutIssue" role="alert">
          Scene unavailable{" "}
          <button
            type="button"
            onClick={() => {
              report("loading");
              retry(revision + 1);
            }}
          >
            Retry scene
          </button>
        </div>
      )}
      <div className="filmText">
        <div className="filmKicker">
          {started
            ? `0${index + 1}  /  ${shot.place}`
            : "From orbit to the abyss"}
        </div>
        <h1 tabIndex={-1} aria-live="polite">
          {started ? (
            shot.title
          ) : (
            <>
              The living
              <br />
              <em>ocean</em>
            </>
          )}
        </h1>
        <p>
          {started ? (
            narration[index]
          ) : (
            <>
              Follow the light from Earth’s sunlit reefs to the dark of the
              abyss.
            </>
          )}
        </p>
        <div className="filmActions">
          <button
            ref={control}
            type="button"
            aria-label={label}
            onClick={toggle}
            disabled={failed && started && !end}
          >
            {end ? (
              <RotateCcw />
            ) : running ? (
              <Pause />
            ) : (
              <Play fill="currentColor" />
            )}
            {started ? (end ? "Replay" : running ? "Pause" : "Resume") : label}
          </button>
          {started ? (
            <a
              href={shot.route}
              onClick={(event) => {
                if (
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                remember(time);
                history.replaceState(
                  { ...history.state, documentarySecond: time },
                  "",
                );
                play(false);
              }}
            >
              Explore here <ArrowUpRight />
            </a>
          ) : (
            <a href="#world">
              <Globe2 /> Explore
            </a>
          )}
          {!started && (
            <a className="firstLink" href="#first-dive">
              <Compass />
              First dive
            </a>
          )}
        </div>
      </div>
      {started && (
        <button
          type="button"
          className="exitCut"
          aria-label="Close documentary"
          onClick={exit}
        >
          <X />
        </button>
      )}
      <div className="filmFoot">
        <div className="filmMeta">
          <span>
            {still && "Still mode · "}
            {started
              ? status === "loading"
                ? "Loading scene…"
                : index === 2
                  ? `${Math.round(depth * progress)} m · Illustrated descent`
                  : index === 3
                    ? `${depth} m · Illustrated coral`
                    : index === 0
                      ? "GEBCO · Illustrated flight"
                      : "Illustrated habitat"
              : "Interactive documentary"}
          </span>
          {started ? (
            <>
              <time>{stamp(time)} / 1:00</time>
              <button
                type="button"
                disabled={end}
                onClick={() => jump(Math.min(duration, (index + 1) * span + 1))}
                aria-label="Next chapter"
              >
                <SkipForward />
              </button>
            </>
          ) : (
            <span>6 chapters · 1 min</span>
          )}
        </div>
        {started && (
          <input
            type="range"
            min="0"
            max={duration}
            step=".1"
            value={time}
            aria-label="Documentary time"
            style={
              {
                "--position": `${(time / duration) * 100}%`,
              } as React.CSSProperties
            }
            aria-valuetext={`${stamp(time)} · ${shot.title}`}
            onChange={(e) => {
              play(false);
              jump(Number(e.target.value));
            }}
          />
        )}
        <nav aria-label="Documentary chapters">
          {shots.map((s, i) => (
            <button
              type="button"
              key={s.name}
              aria-current={index === i ? "step" : undefined}
              aria-label={`Chapter 0${i + 1} ${s.name}`}
              onClick={() => {
                start(true);
                play(false);
                jump(span * i + (i === 0 ? 0 : span * 0.45));
              }}
            >
              <span>0{i + 1}</span> {s.name}
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}
