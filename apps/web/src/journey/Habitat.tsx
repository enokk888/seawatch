import { pointLight, lightPosition } from "./torch";
import type { Visit } from "./SwimFirst";
import { graphics, Still, useDisplay } from "./Stills";
import { RegionStudy } from "./RegionStudy";
import { labels } from "../../../../packages/science/regions";
import { ReefMap } from "./ReefMap";
import type { sunAt } from "../../../../packages/science/reef";
import { VentLab } from "./VentLab";
import { Science } from "./Science";
import {
  type EvidenceNote,
  habitatNote,
  storyNote,
} from "../../../../packages/science/evidence";
import { glide } from "../../../../packages/science/habitatFilm";
import {
  lostRegion,
  tapes,
  tapeAt,
  reunion,
} from "../../../../packages/science/lost";
import {
  region,
  echo,
  fall,
  inRange,
} from "../../../../packages/science/abyssal";
import { midnightStage } from "../../../../packages/science/midnight";
import { useEffect, useRef, useState } from "react";
import {
  Waves,
  Film,
  X,
  Captions,
  ArrowLeft,
  ArrowUpRight,
  Flashlight,
  Minus,
  Plus,
  Pause,
  Play,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { biomes, type Biome } from "../../../../packages/science/biomes";
import { ease } from "../../../../packages/science/orbit";
import type { Diary } from "./diary";
import type { Shutter } from "./album";
import { useMix } from "./Sound";
import "./habitat.css";
import { passage } from "../../../../packages/science/migration";
import { Tide, residents } from "../../../../packages/science/tide";
import {
  end,
  wrecks,
  illustratedDepth,
} from "../../../../packages/science/trench";
import { Roam, type Stroke } from "../../../../packages/science/roam";
import { OpenWater } from "./OpenWater";

const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
export function Habitat({
  visit,
  archive,
  site,
  diary,
  shutter,
}: {
  visit?: Visit;
  site: Biome;
  archive: () => void;
  diary: Diary;
  shutter: Shutter;
}) {
  const direct = !!visit;
  const [requested, requestSamples] = useState(false);
  const lab = useRef<HTMLDialogElement>(null);
  function openStudy() {
    requestSamples(true);
    lab.current?.showModal();
  }
  const openMap = site.id === "lagoon" ? openStudy : undefined;
  const openSamples = site.id === "vents" ? openStudy : undefined;
  const regional =
    site.id === "kelp" || site.id === "arctic" || site.id === "abyss"
      ? site.id
      : undefined;
  const scienceRead = useRef<() => EvidenceNote>(() =>
    habitatNote(site, site.stops[0][0]),
  );
  const ref = useRef<HTMLCanvasElement>(null);
  const { still, setMode } = useDisplay();
  const [status, set] = useState("loading");
  const [attempt, retry] = useState(0);
  const [paused, pause] = useState(
    () =>
      !!visit?.paused || matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [lit, light] = useState(visit?.light ?? true);
  const [stop, select] = useState(0);
  const [moving, travel] = useState(false);
  const [watching, watch] = useState(false);
  const [captions, caption] = useState(true);
  const state = useRef({
    watching: false,
    linger: 0,
    paused,
    lit,
    yaw: 0,
    tilt: 0,
    zoom: 1,
    target: 0,
  });
  const swim = useRef<Roam | undefined>(undefined);
  const anchor = useRef<
    { pose: Roam; lit: boolean; paused: boolean } | undefined
  >(undefined);
  const [crossing, stage] = useState("");
  function explore(lost = false) {
    const p = swim.current;
    if (!p) return;
    p.stop();
    anchor.current = { pose: p, lit, paused };
    const trip = new Roam(site.id, stop, p.tide);
    trip.frontier = true;
    trip.lost = lost;
    trip.reset();
    swim.current = trip;
    stage(lost ? "Lost expeditions" : "Vent garden");
    ref.current?.focus({ preventScroll: true });
  }
  function sail(time: number, midnight = false) {
    const p = swim.current;
    if (!p) return;
    p.stop();
    if (!anchor.current) anchor.current = { pose: p, lit, paused };
    const trip = new Roam(site.id, stop, p.tide);
    trip.offshore(time);
    trip.midnight = midnight;
    swim.current = trip;
    state.current.paused = time < 0;
    pause(time < 0);
    stage(
      midnight
        ? midnightStage(time).name
        : time < 0
          ? "Great migrations"
          : passage(time),
    );
    ref.current?.focus({ preventScroll: true });
  }
  const [free, showFree] = useState(false);
  function beginSwim() {
    swim.current =
      visit?.habitat ??
      new Roam(
        site.id,
        stop,
        new Tide(
          crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
          diary.wreckMemory(),
        ),
      );
    diary.record({
      kind: "swim",
      evidence: habitatNote(site, "Free swim"),
      label: "Free swim",
      region: site.region,
    });
    showFree(true);
  }
  // Lighting, the HUD and the camera must agree even before the next animation frame.
  const redrawLight = useRef<(() => void) | null>(null);
  function applyLight(sun: ReturnType<typeof sunAt>) {
    lab.current?.close();
    document.querySelector<HTMLDialogElement>(".scienceSheet[open]")?.close();
    if (!swim.current) beginSwim();
    const tide = swim.current?.tide;
    if (!tide) return;
    tide.setLight(sun);
    redrawLight.current?.();
    ref.current?.focus({ preventScroll: true });
  }
  const [info, report] = useState({
    depth: illustratedDepth(site.id, visit?.habitat),
    phase: "Day",
    calm: false,
    visit: 0,
    zone: "",
    wreck: "",
    beyond: false,
    riding: false,
    finished: false,
    near: "",
    following: false,
    far: false,
    count: 0,
  });
  const found = useRef(new Set<string>());
  const logged = useRef(new Set<string>());
  const obstacles = useRef<
    ReturnType<typeof import("./biomeSea").sea>["rocks"]
  >([]);
  function stroke(k: Stroke) {
    const pose = swim.current;
    if (!pose) return;
    pose.start(k);
    // Give a short tap a stroke, without jumping forward when changing direction.
    if (state.current.paused || pose.held.size === 1)
      pose.step(0.09, obstacles.current, state.current.paused);
  }
  function leave() {
    if (anchor.current) {
      const a = anchor.current;
      swim.current = a.pose;
      state.current.lit = a.lit;
      light(a.lit);
      state.current.paused = a.paused;
      pause(a.paused);
      anchor.current = undefined;
      stage("");
      ref.current?.focus({ preventScroll: true });
      return;
    }
    swim.current = undefined;
    showFree(false);
    ref.current?.focus({ preventScroll: true });
  }
  function toggle() {
    state.current.paused = !paused;
    pause(!paused);
    if (!paused) swim.current?.stop();
  }
  function shine() {
    sound.cue("lamp");
    state.current.lit = !lit;
    light(!lit);
  }
  const sound = useMix(() => ({
    migration: swim.current?.migration,
    midnight: swim.current?.midnight,
    relay: swim.current?.lost,
    transmission: swim.current?.lost
      ? swim.current.answered && -swim.current.z > 44
      : swim.current?.frontier
        ? !lit && inRange(swim.current.x, swim.current.y, -swim.current.z)
        : undefined,
    still:
      state.current.paused ||
      document.hidden ||
      !!document.querySelector("dialog[open]"),
    depth: swim.current?.frontier
      ? 3200
      : swim.current?.migration !== undefined
        ? swim.current.midnight
          ? 1200
          : 240
        : swim.current?.zone
          ? Math.max(20, (-swim.current.z - 25) * 9)
          : site.mix,
    habitat: swim.current?.lost
      ? "abyss"
      : swim.current?.frontier
        ? swim.current.z > -15
          ? "vents"
          : "abyss"
        : swim.current?.midnight
          ? "abyss"
          : (swim.current?.zone?.habitat ?? site.id),
    meadow:
      !swim.current?.frontier &&
      swim.current?.migration === undefined &&
      !swim.current?.zone &&
      site.id === "lagoon",
    dark: !lit,
    night: swim.current?.tide.darkness,
    motion: swim.current?.speed ?? (moving ? 0.75 : 0),
    pan: swim.current ? Math.sin(swim.current.yaw) : state.current.yaw,
  }));
  function cinema(enabled: boolean) {
    state.current.watching = enabled;
    state.current.linger = 0;
    watch(enabled);
    ref.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        free ||
        status !== "ready" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        document.querySelector("dialog[open]") ||
        (CSS.supports("selector(:popover-open)") &&
          document.querySelector(":popover-open"))
      )
        return;
      if (e.key === "Escape" && watching) cinema(false);
      else if (e.key.toLowerCase() === "f") cinema(!watching);
      else if (watching && e.key === " " && e.target === ref.current) toggle();
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [free, status, watching, paused]);
  function reset() {
    Object.assign(state.current, { yaw: 0, tilt: 0, zoom: 1 });
  }
  function goToStop(i: number) {
    if (i === state.current.target || i < 0 || i > 2) return;
    reset();
    state.current.linger = 0;
    state.current.target = i;
    select(i);
  }
  function look(dx: number, dy: number) {
    if (swim.current) {
      swim.current.turn(dx, dy);
      return;
    }
    const s = state.current;
    s.linger = 0;
    s.yaw = clamp(s.yaw + dx, 1.04);
    s.tilt = clamp(s.tilt + dy, 1.15);
  }
  function zoom(z: number) {
    state.current.zoom = 1.28 + clamp(state.current.zoom + z - 1.28, 0.54);
  }
  useEffect(() => {
    if (still) {
      swim.current?.stop();
      swim.current = undefined;
      anchor.current = undefined;
      state.current.watching = false;
      showFree(false);
      watch(false);
      stage("");
      travel(false);
      set("still");
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (!graphics(el)) {
      setMode("fallback");
      return;
    }
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const s = state.current;
    function reduce() {
      swim.current?.stop();
      s.paused = true;
      pause(true);
    }
    media.addEventListener("change", reduce);
    let active = true,
      raf = 0,
      renderer: ReturnType<typeof import("./biomeSea").sea> | undefined;
    function cleanup() {
      cancelAnimationFrame(raf);
      shutter.current = null;
      redrawLight.current = null;
      renderer?.dispose();
      renderer = undefined;
    }
    function lost() {
      if (!active) return;
      cleanup();
      swim.current = undefined;
      anchor.current = undefined;
      stage("");
      showFree(false);
      s.watching = false;
      watch(false);
      set("failed");
      travel(false);
    }
    el.addEventListener("webglcontextlost", lost);
    set("loading");
    import("./biomeSea")
      .then(({ sea }) => {
        if (!active) return;
        renderer = sea(el, site);
        obstacles.current = renderer.rocks;
        let lastInfo = "";
        let last = performance.now(),
          film = 0,
          t = 0,
          position = s.target,
          start = position,
          goal = position,
          progress = 1,
          arrived = -1,
          previous = "";
        function draw(now: number, immediate = false) {
          if (!active || !renderer || !el) return;
          const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
          last = now;
          if (!immediate) raf = requestAnimationFrame(draw);
          const pose = swim.current;
          if (document.hidden || document.querySelector("dialog[open]")) {
            pose?.stop();
            return;
          }
          const wreckIndex = () =>
            !pose?.frontier && pose?.wreck ? wrecks.indexOf(pose.wreck) : -1;
          if (pose) {
            if (
              pose.migration !== undefined &&
              pose.migration >= 0 &&
              !s.paused
            )
              pose.migration += dt;
            pose.step(dt, renderer.rocks, s.paused);
            if (
              pose.tide.fixedLight &&
              (pose.zone || pose.frontier || pose.migration !== undefined)
            )
              pose.tide.setLight();
            pose.tide.advance(
              s.paused ? 0 : dt,
              wreckIndex(),
              s.lit,
              pose.speed,
              s.paused,
            );
          }
          const mode = Number(s.watching);
          film = s.paused || pose ? mode : film + clamp(mode - film, dt * 1.14);
          if (
            s.watching &&
            !s.paused &&
            progress === 1 &&
            goal === s.target &&
            goal < 2
          ) {
            s.linger += dt;
            if (s.linger >= 12) goToStop(goal + 1);
          }
          const newStop = goal !== s.target;
          if (newStop) {
            goal = s.target;
            start = position;
            progress = 0;
            arrived = -1;
            travel(true);
          }
          if (!s.paused) t += dt;
          progress = glide(
            progress,
            dt,
            Math.abs(start - goal),
            s.watching,
            s.paused,
            newStop,
          );
          position =
            progress === 1 ? goal : start + (goal - start) * ease(progress);
          // Motion always advances the scene. Only compare poses on still frames.
          const key = s.paused
            ? [
                lightPosition(el)?.x,
                lightPosition(el)?.y,
                el.clientWidth,
                el.clientHeight,
                t,
                position,
                film,
                s.yaw,
                s.tilt,
                s.zoom,
                s.lit,
                pose?.x,
                pose?.y,
                pose?.z,
                pose?.yaw,
                pose?.pitch,
                pose?.travel,
                pose?.lost,
                pose?.answered,
                pose?.frontier,
                pose?.migration,
                pose?.midnight,
                pose?.tide.fixedLight,
                pose?.tide.time,
                pose?.tide.calm,
                pose?.riding,
                pose?.following,
              ].join(",")
            : "";
          if (key && key === previous) return;
          previous = key;
          try {
            const framed = renderer.render(
              t,
              position,
              s.yaw,
              s.tilt,
              s.zoom,
              s.lit,
              pose,
              ease(film),
            );
            const offshore = pose?.migration !== undefined;
            const subject = typeof framed === "string" ? framed : "";
            if (pose?.lost) {
              const index = tapeAt(pose.x, pose.y, -pose.z);
              const title = pose.riding
                ? "Following signal"
                : index === 2 && pose.answered
                  ? reunion
                  : (tapes[index]?.site ?? "Lost expeditions");
              if (lastInfo !== title) {
                stage(title);
                lastInfo = title;
              }
              if (subject === reunion && !logged.current.has(subject)) {
                logged.current.add(subject);
                diary.record({
                  kind: "moment",
                  evidence: storyNote("The returning pod", "lost"),
                  label: "the returning pod",
                  region: lostRegion,
                });
              }
            } else if (pose?.frontier) {
              const d = -pose.z;
              const title = pose.riding
                ? "Following the trail"
                : d < fall - 0.1
                  ? "Vent garden"
                  : d < 41
                    ? "Whale fall"
                    : inRange(pose.x, pose.y, d)
                      ? s.lit
                        ? "Silent lander"
                        : echo
                      : "Broken cable";
              if (lastInfo !== title) {
                stage(title);
                lastInfo = title;
              }
              if (subject && !logged.current.has(subject)) {
                logged.current.add(subject);
                diary.record({
                  kind: "moment",
                  evidence: habitatNote(site, subject, pose),
                  label:
                    subject === echo
                      ? "a whale transmission"
                      : `a ${subject.toLowerCase()}`,
                  region,
                });
                if (subject === echo) sound.cue("find");
              }
            } else if (pose?.migration !== undefined) {
              const title = pose.midnight
                ? midnightStage(pose.migration).name
                : subject === "Barrel roll"
                  ? subject
                  : pose.migration < 0
                    ? "Great migrations"
                    : passage(pose.migration);
              if (lastInfo !== title) {
                stage(title);
                lastInfo = title;
              }
              if (subject && !logged.current.has(subject)) {
                logged.current.add(subject);
                diary.record({
                  kind: "moment",
                  evidence: habitatNote(site, subject, pose),
                  label: pose.midnight
                    ? `${/^[au]/i.test(subject) ? "an" : "a"} ${subject.toLowerCase()}`
                    : subject === "Barrel roll"
                      ? "a dolphin barrel roll"
                      : subject === "Whale family"
                        ? "a whale family"
                        : subject === "Dolphin pod"
                          ? "a pod of dolphins"
                          : "a swirling bait ball",
                  region: pose.midnight
                    ? "Illustrated midnight zone"
                    : "Illustrated migration",
                });
              }
            } else if (pose) {
              const near = pose.near;
              const phase = pose.tide.phase,
                calm = !!framed && pose.tide.calm >= 0.98;
              const index = wreckIndex();
              if (index >= 0) pose.tide.memory[index].seen = true;
              const visit = index < 0 ? 0 : pose.tide.memory[index].visits + 1;
              if (
                calm &&
                index >= 0 &&
                pose.tide.darkness > 0.8 &&
                !s.lit &&
                !logged.current.has(residents[index])
              ) {
                logged.current.add(residents[index]);
                diary.record({
                  kind: "moment",
                  evidence: storyNote(residents[index], "passage"),
                  label: residents[index],
                  region: "Illustrated passage",
                });
                sound.cue("find");
              }
              const zone = pose.zone?.label ?? "",
                wreck = pose.wreck?.label ?? "",
                riding = pose.riding,
                beyond = pose.beyond,
                finished = pose.z <= -end;
              for (const label of [zone, wreck]) {
                if (!label || logged.current.has(label)) continue;
                logged.current.add(label);
                diary.record({
                  kind: "discovery",
                  evidence: storyNote(label, "passage"),
                  label,
                  region: "Illustrated passage",
                });
                if (wreck === label) sound.cue("find");
              }
              if (near && !found.current.has(near)) {
                found.current.add(near);
                diary.record({
                  kind: "discovery",
                  evidence: habitatNote(site, near, pose),
                  label: near,
                  region: site.region,
                });
                sound.cue("find");
              }
              const far =
                (direct &&
                  (Math.abs(pose.yaw) > 0.6 || Math.abs(pose.pitch) > 0.5)) ||
                Math.hypot(pose.x - pose.origin, pose.y - 2.3, pose.z - 6) >
                  0.45;
              const depth = illustratedDepth(site.id, pose);
              const update = [
                depth,
                pose.tide.fixedLight,
                phase,
                calm,
                visit,
                zone,
                wreck,
                riding,
                beyond,
                finished,
                near,
                pose.following,
                pose.canResume,
                far,
                found.current.size,
              ].join();
              if (lastInfo !== update) {
                report({
                  depth,
                  phase,
                  calm,
                  visit,
                  zone,
                  wreck,
                  riding,
                  beyond,
                  finished,
                  near,
                  following: pose.following,
                  far,
                  count: found.current.size,
                });
                lastInfo = update;
              }
            } else lastInfo = "";

            const room = renderer;
            const title = pose?.lost
              ? subject || "Signal trench"
              : pose?.frontier
                ? subject || "Abyssal plain"
                : offshore
                  ? subject ||
                    (pose?.midnight ? "Midnight water" : "Open ocean")
                  : pose
                    ? pose.wreck?.label ||
                      pose.zone?.label ||
                      pose.near ||
                      (pose.following ? "Following the guide" : "Free swim")
                    : position === goal
                      ? site.stops[goal][0]
                      : "In transit";
            const beam = s.lit,
              period =
                pose?.frontier || pose?.midnight ? undefined : pose?.tide.phase;
            scienceRead.current = () =>
              habitatNote(
                site,
                direct && title === "Free swim" ? site.name : title,
                pose,
              );
            shutter.current = () => ({
              evidence: scienceRead.current(),
              canvas: room.capture(),
              scene: pose?.lost
                ? lostRegion
                : pose?.frontier
                  ? region
                  : pose?.midnight
                    ? "Illustrated midnight zone"
                    : offshore
                      ? "Illustrated migration"
                      : pose?.zone
                        ? `Illustrated passage · ${pose.zone.label}`
                        : `${site.region} · ${site.name}`,
              subject: title,
              light: [
                period,
                pose?.tide.fixedLight,
                beam ? "Dive light on" : "Dive light off",
              ]
                .filter(Boolean)
                .join(" · "),
            });
            if (position === goal && arrived !== goal) {
              arrived = goal;
              diary.record({
                kind: "place",
                evidence: habitatNote(site, site.stops[goal][0]),
                label: site.stops[goal][0],
                region: site.region,
              });
              if (t > 0 && start !== goal) sound.cue("find");
              travel(false);
              set("ready");
            }
          } catch {
            lost();
          }
        }
        redrawLight.current = () => draw(last, true);
        raf = requestAnimationFrame(draw);
      })
      .catch(lost);
    return () => {
      active = false;
      cleanup();
      media.removeEventListener("change", reduce);
      el.removeEventListener("webglcontextlost", lost);
    };
  }, [attempt, site, diary, shutter, sound, still, setMode]);
  const pointer = useRef<{ id: number; x: number; y: number } | undefined>(
    undefined,
  );
  const next = biomes[(biomes.indexOf(site) + 1) % biomes.length];
  const [title, note] = site.stops[stop];
  const illustrated = still || status === "failed";
  const science = useRef<() => void>(null);
  useEffect(() => {
    if (direct && status === "ready" && !swim.current) beginSwim();
  }, [direct, status]);
  useEffect(() => {
    if (visit && free && swim.current && !anchor.current) {
      visit.habitat = swim.current;
      visit.light = lit;
      visit.paused = paused;
    }
  }, [visit, free, lit, paused, crossing]);
  useEffect(() => {
    if (illustrated)
      diary.record({
        kind: "place",
        label: title,
        evidence: habitatNote(site, title),
        region: site.region,
      });
  }, [diary, illustrated, title, site]);
  const snapshot = new URLSearchParams(location.search).get("snapshot");
  const terrain = new URLSearchParams({
    explore: "world",
    layer: "Terrain",
    at: `${site.lat},${site.lon}`,
  });
  if (snapshot !== null) terrain.set("snapshot", snapshot);
  return (
    <div className="habitat" data-watch={watching}>
      {openSamples && (
        <VentLab requested={requested} dialog={lab} diary={diary} />
      )}
      {openMap && (
        <ReefMap
          dialog={lab}
          requested={requested}
          diary={diary}
          light={
            status === "ready" &&
            !watching &&
            !moving &&
            !anchor.current &&
            !swim.current?.zone
              ? applyLight
              : undefined
          }
        />
      )}
      {regional && (
        <RegionStudy
          requested={requested}
          dialog={lab}
          diary={diary}
          site={regional}
        />
      )}
      <Science
        diary={visit?.diary}
        launch={science}
        swimming={direct && free}
        region={
          regional ? { label: labels[regional], open: openStudy } : undefined
        }
        map={openMap}
        samples={openSamples}
        archive={openSamples ? archive : undefined}
        read={() =>
          illustrated ? habitatNote(site, title) : scienceRead.current()
        }
      />
      {illustrated && <Still name={site.id + stop} label={title} />}
      {!still && (
        <canvas
          hidden={status === "failed"}
          key={attempt}
          ref={ref}
          className="habitatWater"
          tabIndex={0}
          aria-label={
            free
              ? "Free swim. Drag or use arrows to look. WASD to swim, E to rise, Q to dive, Home to reset, Escape to return."
              : "Underwater panorama. Drag or use arrows to look around. Plus and minus zoom. Home resets the view. F toggles watch mode."
          }
          onPointerDown={(e) => {
            if (direct && free && e.isPrimary) pointLight(e);
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onLostPointerCapture={() => {
            pointer.current = undefined;
          }}
          onPointerMove={(e) => {
            if (direct && free && e.isPrimary) pointLight(e);
            const p = pointer.current;
            if (!p || p.id !== e.pointerId) return;
            look((p.x - e.clientX) * 0.005, (e.clientY - p.y) * 0.005);
            p.x = e.clientX;
            p.y = e.clientY;
          }}
          onKeyDown={(e) => {
            if (swim.current) return;
            switch (e.key) {
              case "ArrowLeft":
                look(-0.14, 0);
                break;
              case "ArrowRight":
                look(0.14, 0);
                break;
              case "ArrowUp":
                look(0, 0.14);
                break;
              case "ArrowDown":
                look(0, -0.14);
                break;
              case "+":
              case "=":
                zoom(0.15);
                break;
              case "-":
                zoom(-0.15);
                break;
              case "Home":
                reset();
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
        />
      )}
      {free && swim.current ? (
        <OpenWater
          read={direct ? () => science.current?.() : undefined}
          pose={swim.current}
          diary={diary}
          explore={explore}
          sail={sail}
          crossing={crossing}
          canvas={ref.current}
          leave={() => {
            if (direct && !anchor.current) location.hash = `earth-${site.id}`;
            else leave();
          }}
          lit={lit}
          shine={shine}
          shift={(night, index) => {
            const p = swim.current;
            if (!p) return;
            if (index !== undefined) p.revisit(index);
            else p.tide.change(night);
            state.current.lit = !night;
            light(!night);
            redrawLight.current?.();
          }}
          paused={paused}
          pause={toggle}
          {...info}
          stroke={stroke}
        />
      ) : watching ? (
        <div className="filmOverlay" data-captions={captions}>
          <div className="filmCaption" aria-live="polite">
            <small>
              Illustrated habitat · {site.region} · 0{stop + 1} / 03
            </small>
            {captions && (
              <>
                <strong>{title}</strong>
                <p>{illustrated ? stillNotes[site.id][stop] : note}</p>
              </>
            )}
          </div>
          <div className="filmControls">
            <button
              type="button"
              aria-label="Previous stop"
              disabled={stop === 0}
              onClick={() => goToStop(stop - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              aria-label={paused ? "Resume motion" : "Pause motion"}
              onClick={toggle}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button
              type="button"
              aria-label="Next stop"
              disabled={stop === 2}
              onClick={() => goToStop(stop + 1)}
            >
              <ChevronRight />
            </button>
            <button
              type="button"
              aria-label="Field captions"
              aria-pressed={captions}
              onClick={() => caption(!captions)}
            >
              <Captions />
            </button>
            <button
              type="button"
              aria-label="Exit watch mode"
              title="Exit (Escape)"
              onClick={() => cinema(false)}
            >
              <X />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="habitatShade" />
          <a className="toEarth" href="#ecosystems">
            <ArrowLeft />
            Ecosystems
          </a>
          <a className="toNext" href={`#${next.id}`}>
            {next.name}
            <ChevronRight />
          </a>
          <section className="diveText">
            {openMap ? (
              <button
                className="reefLaunch"
                type="button"
                aria-haspopup="dialog"
                onClick={openMap}
              >
                Maldives · Reef map ↗
              </button>
            ) : openSamples ? (
              <div className="rovLaunches">
                <button
                  className="ventLaunch"
                  type="button"
                  onClick={openSamples}
                  aria-haspopup="dialog"
                >
                  East Pacific Rise · View samples ↗
                </button>
                <button
                  type="button"
                  className="ventLaunch"
                  aria-haspopup="dialog"
                  onClick={archive}
                >
                  ▶ Mariana footage
                </button>
              </div>
            ) : (
              <button
                className="reefLaunch"
                type="button"
                onClick={openStudy}
                aria-haspopup="dialog"
              >
                {site.region} · {regional && labels[regional]} ↗
              </button>
            )}
            <h1 tabIndex={-1}>{site.name}</h1>
            <div aria-live="polite">
              <h2>
                {moving ? "Gliding to " : ""}
                {title}
              </h2>
              <p>{illustrated ? stillNotes[site.id][stop] : note}</p>
            </div>
            {(illustrated || status === "ready") && (
              <div className="routeControls">
                <div className="stations">
                  <button
                    type="button"
                    disabled={stop === 0}
                    aria-label="Previous stop"
                    onClick={() => goToStop(stop - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  {site.stops.map(([name], i) => (
                    <button
                      type="button"
                      key={name}
                      aria-label={`0${i + 1} · ${name}`}
                      title={name}
                      aria-pressed={i === stop}
                      onClick={() => goToStop(i)}
                    >
                      0{i + 1}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={stop === 2}
                    aria-label="Next stop"
                    onClick={() => goToStop(stop + 1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
                {illustrated ? (
                  <small>Still mode</small>
                ) : (
                  <button
                    type="button"
                    className="mint"
                    disabled={moving}
                    onClick={() => {
                      beginSwim();
                    }}
                  >
                    <Waves />
                    Free swim
                  </button>
                )}
              </div>
            )}
            {status === "failed" && !still && (
              <div role="alert">
                3D unavailable.{" "}
                <button type="button" onClick={() => retry(attempt + 1)}>
                  Retry dive
                </button>
              </div>
            )}
            {!still && status === "loading" && (
              <p role="status">Entering the water…</p>
            )}
          </section>
          {status === "ready" && (
            <div className="divePad">
              <button
                type="button"
                aria-label="Dive light"
                aria-pressed={lit}
                onClick={shine}
              >
                <Flashlight />
              </button>
              <button
                type="button"
                aria-label={paused ? "Resume motion" : "Pause motion"}
                onClick={toggle}
              >
                {paused ? <Play /> : <Pause />}
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => zoom(0.2)}
              >
                <Plus />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => zoom(-0.2)}
              >
                <Minus />
              </button>
              <button type="button" aria-label="Reset view" onClick={reset}>
                <RotateCcw />
              </button>
            </div>
          )}
          {status === "ready" && (
            <button
              type="button"
              className="watchFilm"
              aria-label="Watch habitat"
              title="Watch habitat (F)"
              onClick={() => cinema(true)}
            >
              <Film />
              <span>Watch</span>
            </button>
          )}
          <div className="diveBase">
            <span>
              <span className="habitatType">Illustrated habitat</span>{" "}
              <a
                href={site.url}
                title={site.source}
                target="_blank"
                rel="noreferrer"
              >
                Field notes <ArrowUpRight />
              </a>
            </span>
            <a href={`?${terrain}`}>
              Inspect terrain <ArrowUpRight />
            </a>
          </div>
        </>
      )}{" "}
    </div>
  );
}

const stillNotes: Record<Biome["id"], [string, string, string]> = {
  lagoon: [
    "Trace the sweep of the manta’s fins above the coral garden. Reef mantas follow patches of drifting plankton around the atolls.",
    "Look for the layers of table coral and the small fish sheltering beneath their edges.",
    "A school of gold fish marks the edge of the garden where it opens into blue water.",
  ],
  kelp: [
    "Look between the olive fronds for the outline of a sea lion.",
    "Follow the long stipes up to the sunlit canopy. Gas-filled floats help carry the blades toward the surface.",
    "Where the kelp meets the rock, a branching holdfast anchors each giant to the seabed.",
  ],
  arctic: [
    "A beluga passes under a ceiling of ice. Look for its white outline against the blue.",
    "Pale blue ribbons mark openings in the illustrated ice overhead.",
    "Light filters through the ice above the whales. Belugas need access to air.",
  ],
  vents: [
    "Hot fluid mixes with cold seawater above the chimneys, forming a dark plume of tiny mineral particles.",
    "Look for the red plumes among the clusters of pale tubes.",
    "Mineral deposits build up around openings as hot fluids escape.",
  ],
  abyss: [
    "The light tracing these imagined drifters is an artistic interpretation.",
    "Tiny particles hang above the quiet sediment in this illustration of marine snow.",
    "Look for a second ring of blue light beyond the first. These glowing forms are imagined.",
  ],
};
