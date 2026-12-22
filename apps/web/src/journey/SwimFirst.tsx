import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Microscope,
  Waves,
  X,
  Plus,
  SlidersHorizontal,
  Navigation,
  MapPin,
} from "lucide-react";
import { biomes } from "../../../../packages/science/biomes";
import type { Swim } from "../../../../packages/science/swim";
import type { Roam } from "../../../../packages/science/roam";
import type { Diary } from "./diary";
import { useDisplay } from "./Stills";

export const waters = [
  { id: "reef", region: "Gulf of Lion", name: "Lacaze-Duthiers Canyon" },
  ...biomes,
] as const;
export type WaterId = (typeof waters)[number]["id"];
// Only the latest swim stays in memory. Never retain a renderer or canvas.
export type Visit = {
  id: WaterId;
  diary: Diary;
  light: boolean;
  paused: boolean;
  canyon?: Swim;
  habitat?: Roam;
};
const introductions: Record<WaterId, [string, string]> = {
  reef: [
    "Mediterranean Sea",
    "Swim among cold-water corals in a canyon off southern France.",
  ],
  lagoon: [
    "Indian Ocean",
    "Drift above the reef and follow a manta through sunlit water.",
  ],
  kelp: [
    "Pacific Ocean",
    "Slip between the kelp fronds off the California coast.",
  ],
  arctic: ["Arctic waters", "Follow a beluga beneath the ice in Baffin Bay."],
  vents: [
    "Pacific Ocean",
    "Find the dark plumes of hydrothermal vents along the ridge.",
  ],
  abyss: [
    "Deep ocean",
    "Explore the quiet plains far below the sunlit Pacific.",
  ],
};
const previews = import.meta.glob<string>("./stills/*0.webp", {
  eager: true,
  import: "default",
});
import branch from "./stills/branch.webp";
function poster(id: WaterId) {
  return id === "reef" ? branch : previews[`./stills/${id}0.webp`];
}
export function Earth({
  resume,
  id,
  research,
  menu,
}: {
  resume: boolean;
  id: WaterId;
  research: () => void;
  menu: () => void;
}) {
  const { still, mode } = useDisplay();
  const list = useRef<HTMLDialogElement>(null);
  const index = waters.findIndex((s) => s.id === id),
    site = waters[index],
    next = waters[(index + 1) % waters.length];
  const [area, copy] = introductions[site.id];
  return (
    <>
      <section className="earthIntro">
        <div className="oceanKicker">{area}</div>
        <h1 tabIndex={-1}>{site.region}</h1>
        <p>{copy}</p>
        <a
          className="mint launchSwim"
          href={still ? `#${site.id}` : `#swim-${site.id}`}
        >
          <Waves />
          {still
            ? "Explore stills"
            : resume
              ? "Resume swim"
              : "Swim freely"}{" "}
          <ArrowRight />
        </a>
        {still && (
          <button type="button" className="retrySwim" onClick={menu}>
            {mode === "fallback"
              ? "3D unavailable · Try again"
              : "Still mode · Enable swimming"}
          </button>
        )}
      </section>
      <div className="earthFoot">
        <a href={`#earth-${next.id}`} className="nextWater">
          <img src={poster(next.id)} alt="" />
          <span>
            <small>Next destination</small>
            {next.region}
          </span>
          <ChevronRight />
        </a>
        <button
          type="button"
          onClick={() => list.current?.showModal()}
          aria-haspopup="dialog"
        >
          <MapPin />
          Places <ChevronDown />
        </button>
        <button type="button" onClick={research} aria-haspopup="dialog">
          <Microscope />
          Research
        </button>
      </div>
      <dialog
        ref={list}
        className="waterList"
        aria-label="Choose a destination"
      >
        <div>
          <h2>Choose a place</h2>
          <button
            type="button"
            aria-label="Close places"
            onClick={() => list.current?.close()}
          >
            <X />
          </button>
        </div>
        {waters.map((w) => (
          <a
            key={w.id}
            href={`#earth-${w.id}`}
            aria-current={w.id === id ? "location" : undefined}
            onClick={() => list.current?.close()}
          >
            <img loading="lazy" src={poster(w.id)} alt="" />
            <span>
              {w.region}
              <small>{w.name}</small>
            </span>
            <ChevronRight />
          </a>
        ))}
      </dialog>
    </>
  );
}

export function SwimView({
  label,
  read,
  guide,
  action,
  tools,
  depth,
}: {
  label: string;
  read: () => void;
  guide?: () => void;
  action?: string;
  tools: () => void;
  depth?: number;
}) {
  const [hint, show] = useState(true);
  useEffect(() => {
    function hide() {
      show(false);
    }
    function key(e: KeyboardEvent) {
      if (/^[wasdeq]$|^Arrow/i.test(e.key)) hide();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", hide, { once: true });
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", hide);
    };
  }, []);
  return (
    <>
      {depth !== undefined && (
        <div className="swimGauge">
          <b>{depth} m</b>Simulated
        </div>
      )}
      <div className="findWater">
        <button
          className="discoverWater"
          type="button"
          aria-haspopup="dialog"
          onClick={read}
        >
          <Plus />
          {label}
        </button>
      </div>
      {hint && (
        <div className="swimTip">
          <span>WASD to swim · E / Q to rise or dive · </span>Drag to look
        </div>
      )}
      <div className="swimOptions">
        {guide && (
          <button type="button" onClick={guide}>
            <Navigation />
            {action}
          </button>
        )}
        <button
          type="button"
          onClick={tools}
          aria-label="Dive controls"
          title="Dive controls"
        >
          <SlidersHorizontal />
        </button>
      </div>
      <div className="swimCredit">Illustrated ocean</div>
    </>
  );
}
export function Quiet({ close }: { close: () => void }) {
  return (
    <button type="button" className="hideSwimTools" onClick={close}>
      <X />
      Hide controls
    </button>
  );
}
