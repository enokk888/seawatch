import { useEffect, useRef } from "react";
import {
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
import { SwimPad } from "./SwimControls";
import "./swim.css";

export function OpenWater({
  pose,
  canvas,
  leave,
  lit,
  shine,
  paused,
  pause,
  near,
  count,
  following,
  far,
  stroke,
}: {
  pose: Roam;
  canvas: HTMLCanvasElement | null;
  leave: () => void;
  lit: boolean;
  shine: () => void;
  paused: boolean;
  pause: () => void;
  near: string;
  count: number;
  following: boolean;
  far: boolean;
  stroke: (k: Stroke) => void;
}) {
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
  const guide = guides[pose.id];
  return (
    <div className="swim openWater">
      <h1 className="swimTitle">Free swim</h1>
      <div className="swimBar">
        <button type="button" onClick={leave}>
          <ArrowLeft />
          Guided dive
        </button>
        <div>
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
            onClick={pause}
          >
            {paused ? <Play /> : <Pause />}
          </button>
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
      <div className="swimInfo">
        <div aria-live="polite">
          <small>{count} / 3 caves · Illustrated habitat</small>
          <strong>
            {near || (following ? `Following the ${guide}` : "Free swim")}
          </strong>
          <div>
            {near
              ? lit
                ? "Switch off your light to reveal the glow"
                : count === 3
                  ? "All three caves explored"
                  : "Try another stop for a different cave"
              : following
                ? "Move or drag to take control"
                : "Drag to look · Hold arrows to swim"}
            {!following && !near && (
              <span> · WASD · E / Q to rise or dive</span>
            )}
          </div>
        </div>
        <div className="swimActions">
          <button
            type="button"
            className="mint"
            onClick={() => {
              if (following) {
                pose.stop();
                return;
              }
              pose.reset();
              pose.following = true;
              if (paused) pause();
            }}
          >
            <Waves />
            {following
              ? "Take control"
              : far
                ? `Restart with ${guide}`
                : `Follow ${guide}`}
          </button>
        </div>
      </div>
      <SwimPad press={stroke} release={(code) => pose.held.delete(code)} />
    </div>
  );
}
