import { SwimView, Quiet } from "./SwimFirst";
import { OpenTracks } from "./WhaleStudy";
import { Lost } from "./Lost";
import type { Diary } from "./diary";
import { echo, region } from "../../../../packages/science/abyssal";
import { descent } from "../../../../packages/science/midnight";
import { useState, useContext, useEffect, useRef } from "react";
import {
  Fish,
  Radio,
  Mountain,
  Volume2,
  Moon,
  Sun,
  ArrowLeft,
  Flashlight,
  RotateCcw,
  Pause,
  Play,
  Waves,
} from "lucide-react";
import {
  guides,
  type Roam,
  keys,
  type Stroke,
} from "../../../../packages/science/roam";
import { podStart } from "../../../../packages/science/migration";
import { wrecks } from "../../../../packages/science/trench";
import { SwimPad } from "./SwimControls";
import "./swim.css";

export function OpenWater({
  depth,
  read,
  diary,
  explore,
  sail,
  crossing,
  shift,
  phase,
  visit,
  calm,
  pose,
  canvas,
  leave,
  lit,
  shine,
  paused,
  pause,
  zone,
  wreck,
  beyond,
  riding,
  finished,
  near,
  count,
  following,
  far,
  stroke,
}: {
  depth: number;
  read?: () => void;
  diary: Diary;
  explore: (lost?: boolean) => void;
  sail: (time: number, midnight?: boolean) => void;
  crossing: string;
  shift: (night: boolean, index?: number) => void;
  phase: string;
  visit: number;
  calm: boolean;
  pose: Roam;
  canvas: HTMLCanvasElement | null;
  leave: () => void;
  lit: boolean;
  shine: () => void;
  paused: boolean;
  pause: () => void;
  zone: string;
  wreck: string;
  beyond: boolean;
  riding: boolean;
  finished: boolean;
  near: string;
  count: number;
  following: boolean;
  far: boolean;
  stroke: (k: Stroke) => void;
}) {
  const [tools, expand] = useState(false);
  const openTracks = useContext(OpenTracks);
  const actions = useRef({ leave, stroke });
  actions.current = { leave, stroke };
  useEffect(() => {
    canvas?.focus({ preventScroll: true });
    const down = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog[open]") ||
        (CSS.supports("selector(:popover-open)") &&
          document.querySelector(":popover-open"))
      )
        return;
      const k = e.key.toLowerCase() as Stroke;
      if (keys.includes(k)) {
        e.preventDefault();
        if (!e.repeat) actions.current.stroke(k);
      } else if (e.key === "Escape") actions.current.leave();
      else if (e.key === "Home") {
        e.preventDefault();
        pose.reset();
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        pose.turn(
          e.key === "ArrowLeft" ? -0.12 : e.key === "ArrowRight" ? 0.12 : 0,
          e.key === "ArrowUp" ? 0.1 : e.key === "ArrowDown" ? -0.1 : 0,
        );
      }
    };
    const up = (e: KeyboardEvent) =>
      pose.held.delete(e.key.toLowerCase() as Stroke);
    const cancel = () => pose.stop();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      pose.stop();
    };
  }, [canvas, pose]);
  const follow = () => {
    if (following || riding) {
      pose.stop();
      return;
    }
    if (finished) {
      pose.reset();
      return;
    }
    if (beyond) {
      pose.ride();
      if (paused) pause();
      return;
    }
    pose.follow();
    if (paused) pause();
  };
  const guide = guides[pose.id];
  const guideAction = pose.canResume
    ? `Resume with ${guide}`
    : far
      ? `Restart with ${guide}`
      : `Follow ${guide}`;
  const intro = crossing === "Great migrations" || crossing === "Midnight zone";
  const index = descent.findIndex((s) => s.name === crossing);
  const stop = descent[index];
  const next = descent[index + 1];
  return (
    <div className="swim openWater">
      <h1 className="swimTitle">Free swim</h1>
      {read && !tools && !crossing ? (
        <SwimView
          depth={depth}
          lit={lit}
          shine={shine}
          read={read}
          label={
            wreck ||
            zone ||
            near ||
            (far
              ? "About this habitat"
              : {
                  lagoon: "Reef manta ray",
                  kelp: "Kelp forest",
                  arctic: "Beluga whale",
                  vents: "Black smokers",
                  abyss: "Abyssal plain",
                }[pose.id])
          }
          tools={() => expand(true)}
          guide={follow}
          action={
            following || riding
              ? "Take control"
              : finished
                ? "Back to caves"
                : beyond
                  ? "Ride current"
                  : guideAction
          }
        />
      ) : (
        <>
          <div className="swimBar">
            {read && !crossing ? (
              <Quiet close={() => expand(false)} />
            ) : (
              <button type="button" onClick={leave}>
                <ArrowLeft />
                {crossing ? "Back to swim" : "Guided dive"}
              </button>
            )}
            <div>
              <button
                type="button"
                aria-label="Dive light"
                aria-pressed={lit}
                onClick={shine}
              >
                <Flashlight />
              </button>
              {!intro && (
                <button
                  type="button"
                  aria-label={paused ? "Resume motion" : "Pause motion"}
                  onClick={pause}
                >
                  {paused ? <Play /> : <Pause />}
                </button>
              )}
              <button
                type="button"
                aria-label="Return to start"
                title="Return to start (Home)"
                onClick={() => pose.reset()}
              >
                <RotateCcw />
              </button>
            </div>
          </div>
          {pose.lost ? (
            <Lost
              pose={pose}
              diary={diary}
              title={crossing}
              paused={paused}
              resume={pause}
            />
          ) : pose.frontier ? (
            <div className="swimInfo migrationInfo">
              <div aria-live="polite">
                <small>{region}</small>
                <strong>{crossing}</strong>
                <div>
                  {crossing === "Following the trail"
                    ? "Steer to take control"
                    : crossing === "Vent garden"
                      ? "Swim between the chimneys. Follow the blue lights."
                      : crossing === "Whale fall"
                        ? "Swim beneath the ribs. Look for a cable."
                        : crossing === "Broken cable"
                          ? "Follow the cable to its source."
                          : crossing === "Silent lander"
                            ? "A receiver still has power. Try darkness."
                            : "A lost survey plays its last memory."}
                </div>
              </div>
              <div className="swimActions">
                {crossing === "Whale fall" && (
                  <button type="button" onClick={() => pose.overlook()}>
                    Side view
                  </button>
                )}
                <button
                  type="button"
                  className="mint"
                  onClick={() => {
                    if (pose.riding) pose.stop();
                    else if (crossing === "Silent lander") shine();
                    else if (crossing === echo) pose.reset();
                    else {
                      pose.trace();
                      if (paused) pause();
                    }
                  }}
                >
                  {crossing === "Following the trail"
                    ? "Take control"
                    : crossing === "Silent lander"
                      ? "Switch off lamp"
                      : crossing === echo
                        ? "Return to vents"
                        : crossing === "Vent garden"
                          ? "Ride to bones"
                          : "Trace the cable"}
                </button>
              </div>
            </div>
          ) : crossing ? (
            <div className="swimInfo migrationInfo">
              <div aria-live="polite">
                <small>
                  {stop
                    ? "Illustrated midnight zone"
                    : "Open ocean · Illustrated migration"}
                </small>
                <strong>{crossing}</strong>
                <div>
                  {stop
                    ? stop.hint
                    : intro
                      ? "Enable ocean sound to hear the first call."
                      : crossing === "Distant call"
                        ? "A low call rises on your left…"
                        : crossing === "Whale family"
                          ? "Watch for the calf beneath the surface."
                          : crossing === "Silver vortex"
                            ? "The school tightens. Look beyond the silver."
                            : "Swim alongside · Drag to look · Home to centre"}
                </div>
              </div>
              {!stop && (
                <button
                  className="tagLaunch"
                  type="button"
                  onClick={openTracks}
                >
                  Whale field station ↗
                </button>
              )}
              <div className="swimActions">
                {intro ? (
                  <>
                    <button type="button" popoverTarget="oceanMix">
                      <Volume2 />
                      Sound
                    </button>
                    <button
                      type="button"
                      className="mint"
                      onClick={() => sail(0, pose.midnight)}
                    >
                      {stop ? "Begin descent" : "Begin crossing"}
                    </button>
                  </>
                ) : stop ? (
                  <>
                    <button
                      type="button"
                      onClick={() => sail(descent[index - 1].centre, true)}
                    >
                      {index === 1 ? "Overview" : "Previous"}
                    </button>
                    <button
                      type="button"
                      className="mint"
                      onClick={() => sail(next?.centre ?? 0, true)}
                    >
                      {next ? "Next encounter" : "Replay"}
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => sail(0)}>
                      <RotateCcw />
                      Replay
                    </button>
                    {crossing !== "Dolphin pod" &&
                    crossing !== "Barrel roll" ? (
                      <button
                        type="button"
                        className="mint"
                        onClick={() => sail(podStart)}
                      >
                        Join dolphins
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="mint"
                        onClick={() => pose.reset()}
                      >
                        Centre view
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="watchRow">
                <div className="swimTrips">
                  <button type="button" onClick={() => shift(!pose.tide.late)}>
                    {pose.tide.late ? <Sun /> : <Moon />}
                    {pose.tide.late ? "Day dive" : "Night dive"}
                  </button>
                  <button type="button" onClick={() => sail(-1)}>
                    <Fish />
                    Migrations
                  </button>
                  <button type="button" onClick={() => sail(-1, true)}>
                    <Waves />
                    Midnight zone
                  </button>
                  <button type="button" onClick={() => explore()}>
                    <Mountain />
                    Abyssal frontier
                  </button>
                  <button type="button" onClick={() => explore(true)}>
                    <Radio />
                    Lost expeditions
                  </button>
                </div>
                {!far &&
                  !following &&
                  !riding &&
                  pose.tide.memory.some((m) => m.seen) && (
                    <div className="nightReturns">
                      <small>Revisit at night</small>
                      {wrecks.map(
                        (w, i) =>
                          pose.tide.memory[i].seen && (
                            <button
                              key={w.label}
                              type="button"
                              onClick={() => shift(true, i)}
                            >
                              {w.label}
                            </button>
                          ),
                      )}
                    </div>
                  )}
              </div>
              <div className="swimInfo">
                <div aria-live="polite">
                  <small>
                    {phase} ·{" "}
                    {pose.id === "lagoon" &&
                      !zone &&
                      (pose.tide.fixedLight
                        ? `Fixed ${pose.tide.fixedLight} · `
                        : "4 min cycle · ")}
                    {zone
                      ? wreck
                        ? `Visit ${visit}`
                        : "Passage"
                      : `${count} / 3 caves`}{" "}
                    · Illustrated habitat
                  </small>
                  <strong>
                    {wreck ||
                      zone ||
                      near ||
                      (following ? `Following the ${guide}` : "Free swim")}
                  </strong>
                  <div>
                    {finished
                      ? "End of the ridge · Turn back or return to start"
                      : riding
                        ? "Riding the current · Steer to take control"
                        : wreck
                          ? phase === "Night"
                            ? lit
                              ? "Switch off your lamp and hold still"
                              : calm
                                ? wreck === wrecks[0].label
                                  ? "A curious octopus approaches"
                                  : "Moonlit jellies gather around you"
                                : "Stay still and watch the hull"
                            : "Try a night dive to meet the residents"
                          : zone
                            ? "Swim onward or ride the current"
                            : near
                              ? lit
                                ? "Switch off your light to reveal the glow"
                                : count === 3
                                  ? "All three caves explored"
                                  : "Try another stop for a different cave"
                              : following
                                ? "Steer to take control · A current awaits beyond the cave"
                                : "Drag to look · Hold arrows to swim"}
                    {!following && !beyond && (
                      <span> · WASD · E / Q to rise or dive</span>
                    )}
                  </div>
                </div>
                <div className="swimActions">
                  <button type="button" className="mint" onClick={follow}>
                    <Waves />
                    {following || riding
                      ? "Take control"
                      : finished
                        ? "Back to the caves"
                        : beyond
                          ? "Ride current"
                          : guideAction}
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
      <SwimPad press={stroke} release={(code) => pose.held.delete(code)} />
    </div>
  );
}
