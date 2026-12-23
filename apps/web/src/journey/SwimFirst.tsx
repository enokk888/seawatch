import { useEffect, useRef, useState } from "react";
import {
  Flashlight,
  X,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Waves,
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
  ...biomes,
  { id: "reef", region: "Gulf of Lion", name: "Lacaze-Duthiers Canyon" },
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
const introductions: Record<WaterId, string> = {
  reef: "Swim among cold-water corals in a canyon off southern France.",
  lagoon: "Drift above the reef and follow a manta through sunlit water.",
  kelp: "Slip between the kelp fronds off the California coast.",
  arctic: "Follow a beluga beneath the ice in Baffin Bay.",
  vents: "Find the dark plumes of hydrothermal vents along the ridge.",
  abyss: "Explore the quiet plains far below the sunlit Pacific.",
};
const titles: Record<WaterId, string> = {
  lagoon: "Coral gardens",
  kelp: "Kelp forest",
  arctic: "Under the ice",
  vents: "Volcanic vents",
  abyss: "Abyssal plain",
  reef: "Coral canyon",
};
export function Poster({ id }: { id: WaterId }) {
  return <span aria-hidden="true" className={`oceanArt art-${id}`} />;
}
export function Earth({
  resume,
  id,
  menu,
}: {
  resume?: WaterId;
  id: WaterId;
  menu: () => void;
}) {
  const { still, mode } = useDisplay();
  const index = waters.findIndex((w) => w.id === id),
    site = waters[index];
  const cards = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rail = cards.current,
      selected = rail?.children[index] as HTMLElement | undefined;
    if (rail && selected)
      rail.scrollLeft =
        selected.offsetLeft - (rail.clientWidth - selected.offsetWidth) / 2;
  }, [index]);
  const previous = waters[(index + waters.length - 1) % waters.length],
    next = waters[(index + 1) % waters.length];
  return (
    <>
      <section className="earthIntro">
        <div className="oceanKicker">
          <MapPin />
          {site.region}
        </div>
        <h1 tabIndex={-1}>{titles[id]}</h1>
        <p>{introductions[id]}</p>
        <div className="diveActions">
          <a
            className="mint launchSwim"
            href={still ? `#${id}` : `#swim-${id}`}
          >
            <Waves />
            {still
              ? "Explore stills"
              : resume === id
                ? "Resume swim"
                : "Swim freely"}
          </a>
          {still ? (
            <button type="button" className="retrySwim" onClick={menu}>
              {mode === "fallback"
                ? "3D unavailable · Try again"
                : "Still mode · Enable swimming"}
            </button>
          ) : resume && resume !== id ? (
            <a className="returnDive" href={`#swim-${resume}`}>
              Resume {waters.find((w) => w.id === resume)?.region}
              <ArrowRight />
            </a>
          ) : null}
        </div>
      </section>
      <section className="habitatPicker" aria-label="Choose an ecosystem">
        <div className="pickerLine">
          <span>Choose an ecosystem</span>
          <span>0{index + 1} / 06</span>
          <a href={`#earth-${previous.id}`} aria-label="Previous ecosystem">
            <ChevronLeft />
          </a>
          <a
            className="nextWater"
            href={`#earth-${next.id}`}
            aria-label="Next ecosystem"
          >
            <ChevronRight />
          </a>
        </div>
        <div className="ecosystemRail" ref={cards}>
          {waters.map((w) => (
            <a
              key={w.id}
              href={`#earth-${w.id}`}
              aria-current={w.id === id ? "location" : undefined}
              aria-label={`${titles[w.id]} · ${w.region}`}
            >
              <Poster id={w.id} />
              <strong>{titles[w.id]}</strong>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

export function SwimView({
  lit,
  shine,
  label,
  read,
  guide,
  action,
  tools,
  depth,
}: {
  lit: boolean;
  shine: () => void;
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
          <span>
            WASD to swim · E / Q to rise or dive · Point to aim the light ·{" "}
          </span>
          Drag to look
        </div>
      )}
      <div className="swimOptions">
        <button
          className="quickLight"
          type="button"
          aria-label="Dive light"
          title="Dive light"
          aria-pressed={lit}
          onClick={shine}
        >
          <Flashlight />
        </button>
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
