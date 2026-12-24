import { createContext, useContext, useState, type ReactNode } from "react";
import { Leaf, Check } from "lucide-react";
import "./stills.css";

type Mode = "live" | "still" | "fallback";
const key = "seawatch:still-mode";
const ModeContext = createContext<{
  mode: Mode;
  setMode: (mode: Mode) => void;
}>({ mode: "live", setMode: () => {} });
export function Display({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>(() => {
    try {
      return localStorage.getItem(key) === "on" ? "still" : "live";
    } catch {
      return "live";
    }
  });
  return (
    <ModeContext.Provider value={{ mode, setMode }}>
      {children}
    </ModeContext.Provider>
  );
}
export function useDisplay() {
  const { mode, setMode } = useContext(ModeContext);
  return { still: mode !== "live", mode, setMode };
}
export function DisplayChoice() {
  const { still, mode, setMode } = useDisplay();
  const [temporary, warn] = useState(false);
  return (
    <button
      type="button"
      className="stillChoice"
      aria-label="Still mode"
      aria-pressed={still}
      onClick={() => {
        const next = still ? "live" : "still";
        setMode(next);
        try {
          if (still) localStorage.removeItem(key);
          else localStorage.setItem(key, "on");
          warn(false);
        } catch {
          warn(true);
        }
      }}
    >
      <Leaf />
      <span>
        Still mode · {still ? "On" : "Off"}
        <small>
          {mode === "fallback"
            ? "3D unavailable. Turn off to retry. "
            : still
              ? "Illustrated stops and evidence. Turn off for swimming and photography."
              : "Use still illustrations to reduce graphics work. This exits free swim and turns off the camera."}
          {temporary && " This change applies only to this visit."}
        </small>
      </span>
      {still && <Check />}
    </button>
  );
}
export function graphics(canvas: HTMLCanvasElement, world = false) {
  try {
    return !!canvas.getContext("webgl2", { alpha: false, antialias: !world });
  } catch {
    return false;
  }
}
const frames = import.meta.glob<string>("./stills/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
export function Still({
  name,
  label,
  report,
}: {
  name: string;
  label: string;
  report?: (state: "ready" | "failed") => void;
}) {
  const [missing, fail] = useState("");
  const src = frames[`./stills/${name}.webp`];
  if ((missing === name || !src) && !report)
    return (
      <div className="stillMissing" role="alert">
        Illustration unavailable
      </div>
    );
  return (
    <img
      key={name}
      className="stillFrame"
      alt={`${label} · Illustration`}
      src={src}
      onLoad={() => {
        fail("");
        report?.("ready");
      }}
      onError={() => {
        fail(name);
        report?.("failed");
      }}
    />
  );
}
