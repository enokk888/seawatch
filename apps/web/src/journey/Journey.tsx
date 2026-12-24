import { Navigation, Watch, Research, LogShelf } from "./Sections";
import { Earth, waters, type Visit } from "./SwimFirst";
import { Display, DisplayChoice, useDisplay } from "./Stills";
import { stetson, vega } from "../../../../packages/contracts/voyages";
import { ExpeditionArchive } from "./ExpeditionArchive";
import { OpenTracks, WhaleStudy } from "./WhaleStudy";
import { Science } from "./Science";
import {
  surveyNote,
  illustration,
} from "../../../../packages/science/evidence";
import { biomes } from "../../../../packages/science/biomes";
import { Habitat } from "./Habitat";
import { Encyclopedia } from "./Encyclopedia";
import { Journal, type OpenJournal } from "./Journal";
import { Diary } from "./diary";
import { Photography } from "./Photography";
import type { Shutter } from "./album";
import { Sound, SoundContext, SoundTrack, useMix } from "./Sound";
import { flushSync } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Clapperboard,
  Box,
  ArrowDown,
  ArrowUpRight,
  ArrowLeft,
  Bookmark,
  ChevronRight,
  CircleDashed,
  Compass,
  Globe2,
  Layers,
  Menu,
  Search,
  Waves,
  X,
  Pause,
  Play,
  Fish,
  Map as MapIcon,
  Headphones,
  NotebookPen,
  Ship,
} from "lucide-react";
import type { Row } from "../../../../packages/contracts";
import type { Release } from "../notebook/capture";
import { Documentary, stamp } from "./Documentary";
import { Deep } from "./Deep";
import { Reef } from "./Reef";
import { Planet } from "./Planet";
import { orbit } from "../../../../packages/science/orbit";
import { Evidence, Gaps } from "./Survey";
import { Water } from "./Water";
import { Seafloor, bedDepth } from "./Seafloor";
import hero from "./hybrid.webp";
import dive from "./cinematic.webp";
import "./journey.css";
import "./ocean.css";
import "./tide.css";

const scenes = [
  "research",
  "watch",
  "journal",
  "earth",
  "ocean",
  "first-dive",
  "voyages",
  "coverage",
  "cinema",
  "ecosystems",
  ...biomes.map((s) => s.id),
  "life",
  "reef",
  "deep",
  "world",
  "depth",
  "floor",
  "evidence",
  "unknown",
] as const;

function current() {
  return (
    waters
      .flatMap((w) => [`earth-${w.id}`, `swim-${w.id}`])
      .find((s) => location.hash === `#${s}`) ??
    scenes.find((s) => location.hash === `#${s}`) ??
    (location.hash ? "life" : "earth")
  );
}
const dock = [
  ["world", "Explore", Layers],
  ["life", "Life", Fish],
  ["depth", "Depth", Waves],
  ["unknown", "Unknown", CircleDashed],
] as const;

function Descent({
  target: survey,
  pack,
  row,
  full,
}: {
  target: number;
  pack: Release;
  row: Row;
  full: boolean;
}) {
  const { still } = useDisplay();
  const bed = bedDepth(pack, row);
  const [continueDown, extend] = useState(full);
  const target = continueDown && bed !== null && bed > survey ? bed : survey;
  const [depth, set] = useState(0);
  useMix(() => ({ depth }));
  const atCoral = depth === survey && target > survey;
  const [playing, play] = useState(
    () => !still && !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!playing) return;
    if (atCoral) {
      let remaining = 2700;
      const hold = setInterval(() => {
        if (document.hidden || document.querySelector("dialog[open]")) return;
        remaining -= 100;
        if (remaining <= 0) set(Math.min(survey + 0.01, target));
      }, 100);
      return () => clearInterval(hold);
    }
    let last = performance.now();
    const id = setInterval(
      () => {
        const now = performance.now(),
          delta = Math.min(still ? 150 : 100, now - last);
        last = now;
        if (!document.hidden && !document.querySelector("dialog[open]"))
          set((d) =>
            Math.min(
              d < survey ? survey : target,
              d + (delta * survey) / (d >= survey ? 13500 : 8500),
            ),
          );
      },
      still ? 120 : 40,
    );
    return () => clearInterval(id);
  }, [playing, target, survey, atCoral, still]);
  useEffect(() => {
    if (depth === target) play(false);
  }, [depth, target]);
  const done = depth === target;
  const below = depth > survey;
  const next = done && !below && bed !== null && bed > survey;
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pause = () => play(false);
    motion.addEventListener("change", pause);
    return () => motion.removeEventListener("change", pause);
  }, []);
  return (
    <>
      <Science
        read={() =>
          depth === survey
            ? surveyNote(row, pack, "Cold-water coral")
            : illustration(
                "Canyon descent",
                "The camera travels through illustrated water. The coral depth comes from the survey and the seabed from a terrain grid. Depths along the way are simulated.",
              )
        }
      />
      {!still && <Water progress={Math.min(1, depth / survey)} />}
      {below && (
        <Seafloor
          pack={pack}
          row={row}
          z={depth}
          opacity={Math.min(
            1,
            (depth - survey) / Math.min(35, target - survey),
          )}
        />
      )}
      <div className="story">
        <div className="overline">Lacaze-Duthiers Canyon</div>
        <h1 tabIndex={-1}>
          {below ? (
            <>
              Canyon
              <br />
              <em>floor</em>
            </>
          ) : (
            <>
              Gardens in
              <br />
              <em>the dark</em>
            </>
          )}
        </h1>
        <p>
          {atCoral
            ? `Coral recorded at ${survey} m. The mapped floor lies deeper, at ${bed} m.`
            : below
              ? `GEBCO places the seabed at ${bed} m in this grid cell. The coral survey recorded ${survey} m.`
              : done
                ? "At the survey depth. See what the team recorded here."
                : "Follow the descent to a cold-water coral sighting."}
        </p>
        <div className="depthLine">
          <button
            type="button"
            aria-label={
              playing
                ? "Pause descent"
                : done
                  ? "Replay descent"
                  : "Resume descent"
            }
            onClick={() => {
              if (done) set(0);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <output aria-live="off">{done ? target : Math.floor(depth)} m</output>
          <span> / {target} m</span>
        </div>
        <input
          aria-label="Illustrative depth in metres"
          type="range"
          min={0}
          max={target}
          step="any"
          value={done ? target : Math.floor(depth)}
          onChange={(e) => {
            play(false);
            set(+e.target.value);
          }}
        />
        <div className="storyActions">
          {!done && (
            <button
              type="button"
              className="mint"
              onClick={() => {
                play(false);
                set(target);
              }}
            >
              Skip to {target} m <ArrowDown />
            </button>
          )}
          {next && (
            <button
              type="button"
              className="mint"
              onClick={() => {
                extend(true);
                set(Math.min(survey + 0.01, bed));
                play(true);
              }}
            >
              Floor · {bed} m <ArrowDown />
            </button>
          )}
          <a className={done && !next ? "mint" : ""} href="#evidence">
            View evidence <ArrowUpRight />
          </a>
        </div>
        {done && (
          <>
            <a href="#reef" className="reefEntry">
              <Box />
              Explore in 3D
            </a>
            <a href="#deep" className="deepEntry">
              <ArrowDown />
              Deep descent
            </a>
          </>
        )}
      </div>
    </>
  );
}

function Directory({
  simple,
  research,
  archive,
  station,
  guide,
  pack,
  row,
  search,
  close,
}: {
  pack: Release;
  row: Row;
  guide: (kind: string) => void;
  archive: () => void;
  station: () => void;
  search: boolean;
  simple: boolean;
  research: boolean;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, filter] = useState("");
  const { still } = useDisplay();
  useEffect(() => {
    ref.current?.showModal();
    if (search) ref.current?.querySelector("input")?.focus();
  }, [search]);
  const atlas = `?release=${pack.revision}`;
  const [section, choose] = useState(research ? "Map" : "Explore");
  const sections: Record<string, string[]> = {
    Explore: ["First dive", "The living ocean", "Deep descent"],
    Map: [
      "Research atlas",
      "Ocean terrain",
      "Regional field guide",
      "Monterey Bay",
      "Ocean evidence",
      "Survey gaps",
      "Canyon survey",
    ],
    Expeditions: ["Expedition atlas", "Ocean cinema", "Expedition log"],
    Instruments: ["Dive lab", "Ocean sounds", "Notebook"],
  };
  const links = [
    [
      "First dive",
      "Meet a coral, check the survey and keep a journal",
      "#first-dive",
      Waves,
    ],
    [
      "Ocean cinema",
      "Compare Mariana vents, Stetson Mesa and Vega Baja",
      `${atlas}&view=journey&pair=pacific#cinema`,
      Clapperboard,
    ],
    [
      "Expedition atlas",
      "Research ships, ROV profiles and footage",
      "#voyages",
      Globe2,
    ],
    [
      "Ocean ecosystems",
      "Five illustrated dives around Earth",
      "#ecosystems",
      Globe2,
    ],
    ["Gulf of Lion", "Lacaze-Duthiers Canyon · Coral", "#life", Fish],
    [
      "Canyon survey",
      `${row.cruise} · ${row.dive} · ${row.description}`,
      "#evidence",
      Bookmark,
    ],
    ["Deep descent", "Canyon walls and survey limits", "#deep", ArrowDown],
    ["Explore in 3D", "Coral, hake and squid", "#reef", Box],
    [
      "The living ocean",
      "Watch the interactive documentary",
      "#ocean",
      Clapperboard,
    ],
    ["Ocean globe", "Explore the world", "#world", Globe2],
    [
      "Ocean evidence",
      "Species records, seabed sources and gaps",
      "#coverage",
      CircleDashed,
    ],
    ["Survey gaps", "What remains unknown?", "#unknown", CircleDashed],
    ["Research atlas", "Observations, filters and sources", atlas, MapIcon],
    [
      "Regional field guide",
      "Species and habitats · Gulf of Lion",
      "?explore=lion",
      Fish,
    ],
    ["Monterey Bay", "Pacific field guide", "?explore=monterey", Compass],
    [
      "Ocean terrain",
      "Undersea places and bathymetry",
      "?explore=world",
      Layers,
    ],
    [
      "Dive lab",
      "Water profiles and sections",
      `?view=dive&release=${pack.revision}`,
      Waves,
    ],
    [
      "Expedition log",
      "CALADU",
      `?view=expedition&release=${pack.revision}`,
      Ship,
    ],
    ["Ocean sounds", "Listen to recordings", "?view=sound", Headphones],
    ["Notebook", "Private investigations", "?view=notebook", NotebookPen],
  ] as const;
  const showArchive =
    "expedition archive mariana vents video rov footage black smoker submarine".includes(
      query.trim().toLowerCase(),
    );
  const showStation =
    "fin whale field station migration tracks hydrophone recording".includes(
      query.trim().toLowerCase(),
    );
  const showGuide = "ocean encyclopedia field guide creatures".includes(
    query.trim().toLowerCase(),
  );
  const displayChoice = "still mode battery graphics performance".includes(
    query.trim().toLowerCase(),
  );
  const term = query.trim().toLowerCase();
  const results = links.filter(([title, desc]) =>
    simple && !term
      ? sections[section].includes(title)
      : `${title} ${desc}`.toLowerCase().includes(term),
  );
  const swims = waters.filter(
    (w) =>
      term &&
      `swim freely swimming dive ${w.region} ${w.name}`
        .toLowerCase()
        .includes(term),
  );
  return (
    <dialog
      className="directory"
      aria-label="Destinations"
      ref={ref}
      onClose={close}
    >
      <div>
        <h2>
          {simple ? (research ? "Research" : "SeaWatch") : "Explore SeaWatch"}
        </h2>
        <button
          type="button"
          aria-label="Close destinations"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </div>
      <input
        type="search"
        aria-label="Search destinations"
        placeholder="Find a destination or tool"
        value={query}
        onChange={(e) => filter(e.target.value)}
      />
      {simple && !research && !term && (
        <div className="seaLinks">
          <a href="#watch">
            <Clapperboard /> Watch
          </a>
          <a href="#research">
            <Compass /> Research
          </a>
          <a href="#journal">
            <Bookmark /> Journal
          </a>
        </div>
      )}
      {simple && !term && (
        <div className="oceanSections">
          {Object.keys(sections).map((name) => (
            <button
              type="button"
              key={name}
              onClick={() => choose(name)}
              aria-pressed={section === name}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {displayChoice && (!simple || term || section === "Explore") && (
        <DisplayChoice />
      )}
      {swims.map((w) => (
        <a
          href={still ? `#${w.id}` : `#swim-${w.id}`}
          key={w.id}
          onClick={() => ref.current?.close()}
        >
          <Waves />
          <span>
            {still ? "Explore stills" : "Swim freely"} · {w.region}
            <small>{w.name}</small>
          </span>
          <ChevronRight />
        </a>
      ))}
      {!simple && !term && (
        <a href="#earth">
          <Globe2 />
          <span>
            Earth<small>Choose a place to swim freely</small>
          </span>
          <ChevronRight />
        </a>
      )}
      {showGuide && (!simple || term || section === "Map") && (
        <button
          type="button"
          className="ecoEntry"
          onClick={() => {
            ref.current?.close();
            guide("all");
          }}
        >
          <Fish />
          <span>
            Ocean encyclopedia
            <small>Illustrations, observations and discoveries</small>
          </span>
          <ChevronRight />
        </button>
      )}
      {showStation && (!simple || term || section === "Instruments") && (
        <button
          type="button"
          className="stationEntry"
          onClick={() => {
            ref.current?.close();
            station();
          }}
        >
          <Headphones />
          <span>
            Whale field station
            <small>Fin whale tracks and a hydrophone recording</small>
          </span>
          <ChevronRight />
        </button>
      )}
      {showArchive && (!simple || term || section === "Expeditions") && (
        <button
          type="button"
          className="archiveEntry"
          onClick={() => {
            ref.current?.close();
            archive();
          }}
        >
          <Clapperboard />
          <span>
            Expedition archive<small>Mariana vents · ROV footage</small>
          </span>
          <ChevronRight />
        </button>
      )}
      {!displayChoice &&
        !results.length &&
        !swims.length &&
        !showGuide &&
        !showStation &&
        !showArchive && <p>No destinations found. Try “coral” or “atlas”.</p>}
      {results.map(([title, desc, url, Icon]) => (
        <a href={url} key={title} onClick={() => ref.current?.close()}>
          <Icon />
          <span>
            {simple
              ? ((
                  {
                    "Dive lab": "Water profiles",
                    "Expedition log": "CALADU cruise log",
                    "The living ocean": "Watch documentary",
                    Notebook: "Research notebook",
                  } as Record<string, string>
                )[title] ?? title)
              : title}
            <small>{desc}</small>
          </span>
          <ChevronRight />
        </a>
      ))}
    </dialog>
  );
}

export function Journey({ pack }: { pack: Release }) {
  const [track] = useState(() => new SoundTrack());
  return (
    <SoundContext.Provider value={track}>
      <Display>
        <Chapters pack={pack} />
      </Display>
    </SoundContext.Provider>
  );
}
function Chapters({ pack }: { pack: Release }) {
  const { still } = useDisplay();
  const shutter = useRef<Shutter["current"]>(null);
  const [center, move] = useState(() =>
    current() === "earth"
      ? { lon: waters[0].lon, lat: waters[0].lat, zoom: 0 }
      : orbit,
  );
  const [route, go] = useState(current);
  // Leaving the introduction keeps the same mounted reef, camera and diary.
  const home = route === "earth" || route.startsWith("earth-");
  const section =
    route === "research" || route === "watch" || route === "journal";
  const direct = route.startsWith("swim-");
  const water = waters.find((w) => route.endsWith(`-${w.id}`)) ?? waters[0];
  const scene = home
    ? "earth"
    : direct
      ? water.id
      : route === "first-dive"
        ? "reef"
        : route;
  const [bookmark, remember] = useState<number>();
  const journal = useRef<OpenJournal>(null);
  const [last, rememberSwim] = useState<Visit>();
  const resume =
    last && !last.diary.deleted && (last.canyon || last.habitat)
      ? last.id
      : undefined;
  const visit = useMemo<Visit | undefined>(
    () =>
      direct
        ? last?.id === water.id && !last.diary.deleted
          ? last
          : {
              id: water.id,
              diary: new Diary(pack.revision, pack.synthetic),
              light: true,
              paused: matchMedia("(prefers-reduced-motion: reduce)").matches,
            }
        : undefined,
    [direct, last, water, pack],
  );
  useEffect(() => {
    if (visit) rememberSwim(visit);
  }, [visit]);
  const chapter = useMemo(
    () => new Diary(pack.revision, pack.synthetic),
    [scene, pack],
  );
  const diary =
    visit?.diary ??
    ((home || section) && resume ? last?.diary : undefined) ??
    chapter;
  const [profile, guide] = useState<string>();
  const [archive, openArchive] = useState(
    () => new URLSearchParams(location.search).get("study") === "rov",
  );
  function showFilm(cut: number, second: number, site: number) {
    const url = new URL(location.href);
    url.searchParams.set("cut", String(cut));
    url.searchParams.set("second", String(second));
    url.searchParams.set("study", "rov");
    if (site === 2) url.searchParams.set("film", vega);
    else if (site === 1) url.searchParams.set("film", stetson);
    else url.searchParams.delete("film");
    if (scene === "watch")
      history.pushState({ ...history.state, seaFilm: true }, "", url);
    else history.replaceState(history.state, "", url);
    openArchive(true);
  }
  useEffect(() => {
    if (route !== "watch") return;
    function sync() {
      openArchive(new URLSearchParams(location.search).get("study") === "rov");
    }
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [route]);
  const [station, openStation] = useState(
    () => new URLSearchParams(location.search).get("study") === "fin",
  );
  const [panel, show] = useState<"search" | "menu" | "research">();
  const [artError, fail] = useState(false);
  const root = useRef<HTMLElement>(null);
  const row = pack.rows.find(
    (r) =>
      r.status === "positive" &&
      r.depth !== null &&
      r.depth > 0 &&
      r.flags[0] === "1",
  );
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("view", "journey");
    url.searchParams.set("release", pack.revision);
    history.replaceState(history.state, "", url);
    function change() {
      const update = () => {
        flushSync(() => {
          guide(undefined);
          go(current());
          show(undefined);
        });
        root.current?.querySelector("h1")?.focus({ preventScroll: true });
      };
      if (
        !still &&
        document.startViewTransition &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        document.startViewTransition(update);
      } else update();
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [pack.revision, still]);
  useEffect(() => {
    const target = biomes.find((b) => b.id === scene);
    if (target) move({ lon: target.lon, lat: target.lat, zoom: 0.44 });
  }, [scene]);
  if (!row?.depth)
    return (
      <main className="loading">
        <h1>No matching coral dive in this release</h1>
        <a href={`?release=${pack.revision}`}>Open the survey atlas</a>
      </main>
    );
  const date = new Date(row.date).toLocaleDateString("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const site = biomes.find((b) => b.id === scene);
  const opening = scene === "ocean",
    life = scene === "life",
    world =
      scene === "coverage" ||
      scene === "cinema" ||
      scene === "voyages" ||
      scene === "world" ||
      scene === "ecosystems",
    depth = scene === "depth" || scene === "floor";
  return (
    <main
      className={`journey ${home || section ? "tide" : ""} ${direct ? "directSwim" : ""} j-${depth ? "depth" : world ? "world" : site ? "reef" : scene}`}
      ref={root}
    >
      <div className="jtop">
        {direct ? (
          <a className="backEarth" href={`#earth-${water.id}`}>
            <ArrowLeft />
            Earth<span>{water.region}</span>
          </a>
        ) : !home && !section && !opening && bookmark !== undefined ? (
          <a
            href="#ocean"
            className="filmReturn"
            aria-label={`Return to film at ${stamp(bookmark)}`}
            title="Return to film"
          >
            <Clapperboard />
            <span>Return to film</span>
            <time>{stamp(bookmark)}</time>
          </a>
        ) : (
          <a href="#earth" className="jbrand">
            <Waves />
            SeaWatch
          </a>
        )}
        {(home || section) && (
          <Navigation
            active={scene}
            home={
              home ? `earth-${water.id}` : resume ? `earth-${resume}` : "earth"
            }
          />
        )}
        {!home && !section && !direct && !opening && (
          <div className="crumb">
            <a href="#world">
              <Globe2 />
              World
            </a>
            {site ? (
              <span> / {site.region}</span>
            ) : (
              !world && (
                <>
                  <ChevronRight />
                  Mediterranean
                  <ChevronRight />
                  <a href="#life">Gulf of Lion</a>
                </>
              )
            )}
          </div>
        )}
        <div className="tools">
          <div id="scienceDock" />
          <Journal
            ref={journal}
            guide={guide}
            diary={diary}
            key={`journal${scene}`}
          />
          <Photography
            openChapter={(photo) => journal.current?.(photo) ?? false}
            chapter={diary.id}
            key={scene}
            shutter={shutter}
            enabled={!still && (!!site || scene === "reef" || scene === "deep")}
            synthetic={pack.synthetic}
            revision={pack.revision}
          />
          <Sound scene={scene} quiet={station || archive} />
          {!home && !section && !direct && (
            <>
              <button
                type="button"
                aria-label="Search destinations"
                onClick={() => show("search")}
              >
                <Search />
              </button>
              <a href="?view=notebook" aria-label="Open notebook">
                <Bookmark />
              </a>
            </>
          )}
          <button type="button" aria-label="Menu" onClick={() => show("menu")}>
            <Menu />
          </button>
        </div>
      </div>
      {pack.synthetic ? (
        <span className="jnotice">Synthetic demo data</span>
      ) : pack.latest !== pack.revision ? (
        <a className="jnotice" href="/">
          Pinned survey · Open latest
        </a>
      ) : null}
      <div key={direct ? route : scene} className="chapter">
        {opening && (
          <Documentary
            bookmark={bookmark}
            remember={remember}
            pack={pack}
            row={row}
          />
        )}
        {(life || depth) && (
          <>
            <img
              alt=""
              className="backdrop"
              src={life ? hero : dive}
              onError={() => fail(true)}
              onLoad={() => fail(false)}
            />
            <div className="vignette" />
          </>
        )}
        {life && (
          <>
            <Science read={() => surveyNote(row, pack, "Cold-water coral")} />
            <div className="story">
              <div className="overline">Lacaze-Duthiers Canyon</div>
              <h1 tabIndex={-1}>
                Cold-water
                <br />
                coral
              </h1>
              <em>
                {pack.synthetic ? "Practice observation" : "Madrepora oculata"}
              </em>
              <p>Recorded on {date}</p>
              <div className="storyActions">
                <a className="mint" href="#depth">
                  Dive here <ArrowDown />
                </a>
                <a href="#evidence">
                  View evidence <ArrowUpRight />
                </a>
              </div>
              <a href="#reef" className="reefEntry">
                <Box />
                Explore in 3D
              </a>
              <a href="#deep" className="deepEntry">
                <ArrowDown />
                Deep descent
              </a>
            </div>
            <a className="jpin" href="#evidence">
              <span />
              Coral detected <b>·</b> {row.depth} m
            </a>
          </>
        )}
        {depth && (
          <Descent
            target={row.depth}
            row={row}
            pack={pack}
            full={scene === "floor"}
          />
        )}
        {scene === "deep" && (
          <Deep
            film={() => showFilm(0, 0, 1)}
            diary={diary}
            pack={pack}
            row={row}
            shutter={shutter}
          />
        )}
        {scene === "reef" && (
          <Reef
            visit={visit}
            first={route === "first-dive"}
            openLog={(finish) => journal.current?.(undefined, finish) ?? false}
            guide={guide}
            diary={diary}
            pack={pack}
            row={row}
            shutter={shutter}
          />
        )}
        {site && (
          <OpenTracks.Provider value={() => openStation(true)}>
            <Habitat
              visit={visit}
              archive={() => openArchive(true)}
              site={site}
              diary={diary}
              shutter={shutter}
            />
          </OpenTracks.Provider>
        )}
        {scene === "watch" && (
          <Watch practice={pack.synthetic} play={showFilm} />
        )}
        {scene === "research" && (
          <Research
            revision={pack.revision}
            station={() => openStation(true)}
            tools={() => show("research")}
          />
        )}
        {scene === "journal" && (
          <LogShelf
            diary={diary}
            resume={still ? undefined : resume}
            album={() =>
              root.current
                ?.querySelector<HTMLButtonElement>(
                  '.tools [aria-label="Expedition album"]',
                )
                ?.click()
            }
            open={(id) => journal.current?.(undefined, undefined, id)}
          />
        )}
        {home && (
          <Earth resume={resume} id={water.id} menu={() => show("menu")} />
        )}
        {(home || world) && (
          <Planet
            key={String(scene === "coverage")}
            home={home ? water : undefined}
            coverage={scene === "coverage"}
            voyages={scene === "voyages" || scene === "cinema"}
            cinema={scene === "cinema"}
            blocked={archive || station || !!panel}
            showFilm={showFilm}
            expeditions={scene === "ecosystems"}
            pack={pack}
            row={row}
            camera={center}
            move={move}
          />
        )}
        {scene === "evidence" && <Evidence pack={pack} anchor={row} />}
        {scene === "unknown" && <Gaps pack={pack} anchor={row} />}
      </div>
      {!opening &&
        !home &&
        !section &&
        !site &&
        scene !== "voyages" &&
        scene !== "cinema" &&
        scene !== "coverage" &&
        scene !== "ecosystems" &&
        scene !== "reef" &&
        scene !== "deep" && (
          <nav className="jdock" aria-label="Journey">
            {dock.map(([key, title, Icon]) => (
              <a
                key={key}
                href={`#${key}`}
                aria-current={
                  (scene === "evidence" ? "life" : depth ? "depth" : scene) ===
                  key
                    ? "page"
                    : undefined
                }
              >
                <Icon />
                {title}
              </a>
            ))}
          </nav>
        )}
      {(life || depth) && (
        <span className="artLabel">
          {artError ? "Illustration unavailable" : "Illustrative scene"}
        </span>
      )}
      {profile && (
        <Encyclopedia
          initial={profile}
          diary={diary}
          synthetic={pack.synthetic}
          close={() => guide(undefined)}
        />
      )}
      {archive && (
        <ExpeditionArchive
          diary={diary}
          release={pack.revision}
          close={() => {
            openArchive(false);
            if (scene === "watch" && history.state?.seaFilm) {
              history.back();
              return;
            }
            const url = new URL(location.href);
            for (const key of ["study", "film", "cut", "second"])
              url.searchParams.delete(key);
            history.replaceState(history.state, "", url);
          }}
        />
      )}
      {station && (
        <WhaleStudy
          diary={diary}
          close={() => {
            openStation(false);
            const url = new URL(location.href);
            url.searchParams.delete("study");
            history.replaceState(history.state, "", url);
          }}
        />
      )}
      {panel && (
        <Directory
          archive={() => openArchive(true)}
          station={() => openStation(true)}
          guide={guide}
          pack={pack}
          row={row}
          simple={home || section || direct}
          research={panel === "research"}
          search={panel === "search"}
          close={() => show(undefined)}
        />
      )}
    </main>
  );
}
