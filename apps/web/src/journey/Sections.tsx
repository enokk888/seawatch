import { useEffect, useState } from "react";
import {
  Compass,
  Clapperboard,
  Telescope,
  BookOpen,
  Play,
  ArrowRight,
  MapPin,
  Waves,
  Images,
} from "lucide-react";
import {
  fetchArchive,
  type Archive,
} from "../../../../packages/contracts/footage";
import { stetson, vega } from "../../../../packages/contracts/voyages";
import { filmChapter } from "../../../../packages/science/footage";
import { Thumb } from "./ExpeditionArchive";
import { heading, type Diary } from "./diary";
import { Poster, waters, type WaterId } from "./SwimFirst";

export function Navigation({ active, home }: { active: string; home: string }) {
  return (
    <nav className="seaTabs" aria-label="SeaWatch">
      {(
        [
          [home, "Explore", Compass],
          ["watch", "Watch", Clapperboard],
          ["research", "Research", Telescope],
          ["journal", "Journal", BookOpen],
        ] as const
      ).map(([hash, title, Icon], i) => (
        <a
          key={title}
          aria-current={
            (i === 0 ? active === "earth" : active === hash)
              ? "page"
              : undefined
          }
          href={`#${hash}`}
        >
          <Icon />
          {title}
        </a>
      ))}
    </nav>
  );
}
const films = ["Mariana back-arc", "Stetson Mesa South", "Vega Baja"];
type PlayFilm = (cut: number, second: number, site: number) => void;
function Collection({
  site,
  practice,
  play,
}: {
  site: number;
  practice: boolean;
  play: PlayFilm;
}) {
  const [data, set] = useState<Archive>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    fail(false);
    fetchArchive(practice, c.signal, [null, stetson, vega][site])
      .then((d) => {
        if (!c.signal.aborted) set(d);
      })
      .catch(() => {
        if (!c.signal.aborted) fail(true);
      });
    return () => c.abort();
  }, [site, practice, attempt]);
  const title = practice ? "Practice timeline" : films[site];
  if (!data)
    return error ? (
      <p role="alert">
        {title} unavailable.{" "}
        <button type="button" onClick={() => retry(attempt + 1)}>
          Retry
        </button>
      </p>
    ) : (
      <p role="status">Checking {title}…</p>
    );
  const feature = filmChapter(data.revision, 0);
  return (
    <>
      {site === 0 && !practice && (
        <div className="seaFeature">
          <Thumb file={data.items[0].preview} />
          <div>
            <small>NOAA · {title}</small>
            <h1>{feature.title}</h1>
            <p>{feature.observe}</p>
            <button
              className="mint"
              type="button"
              onClick={() => play(0, 0, site)}
            >
              <Play />
              Watch film
            </button>
          </div>
        </div>
      )}
      <h2>{title}</h2>
      <div className="seaGrid">
        {data.items.map((cut, i) => (
          <button
            type="button"
            className="filmTile"
            key={cut.name}
            onClick={() => play(i, 0, site)}
          >
            <span>
              <Thumb file={cut.preview} />
              <em>{cut.samples.length} s</em>
            </span>
            <strong>
              {practice ? cut.name : filmChapter(data.revision, i).title}
            </strong>
          </button>
        ))}
      </div>
    </>
  );
}
export function Watch({
  practice,
  play,
}: {
  practice: boolean;
  play: PlayFilm;
}) {
  return (
    <div className="seaPage">
      <div className="seaLinks">
        <a href="#ocean">
          Watch documentary <ArrowRight />
        </a>
        <a href="#cinema">
          Compare expeditions <ArrowRight />
        </a>
      </div>
      {(practice ? [0] : [0, 1, 2]).map((site) => (
        <Collection key={site} practice={practice} site={site} play={play} />
      ))}
    </div>
  );
}
export function Research({
  revision,
  station,
  tools,
}: {
  revision: string;
  station: () => void;
  tools: () => void;
}) {
  const questions: [WaterId, string, string][] = [
    ["arctic", "Where did a whale travel?", ""],
    ["kelp", "What does the ocean sound like?", "?view=sound"],
    ["abyss", "What remains unknown?", "#coverage"],
    ["reef", "Where was coral recorded?", "#evidence"],
    ["vents", "Where have ROVs explored?", "#voyages"],
    ["lagoon", "What shapes the seafloor?", "?explore=world"],
  ];
  return (
    <div className="seaPage">
      <small>Field guide · Illustrated habitats</small>
      <h1>What are you curious about?</h1>
      <div className="seaGrid">
        {questions.map(([id, text, url]) => {
          const contents = (
            <>
              <Poster id={id} />
              <strong>
                {text}
                <ArrowRight />
              </strong>
            </>
          );
          return url ? (
            <a className="questionTile" key={id} href={url}>
              {contents}
            </a>
          ) : (
            <button
              className="questionTile"
              type="button"
              key={id}
              onClick={station}
            >
              {contents}
            </button>
          );
        })}
      </div>
      <div className="seaLinks">
        <a href={`?view=atlas&release=${revision}`}>
          <MapPin /> Research atlas
        </a>
        <button type="button" onClick={tools}>
          All research tools <ArrowRight />
        </button>
      </div>
    </div>
  );
}
export function LogShelf({
  diary,
  open,
  album,
  resume,
}: {
  diary: Diary;
  open: (id?: string) => void;
  album: () => void;
  resume?: WaterId;
}) {
  const [chapters, set] = useState(() => diary.read(false));
  useEffect(() => {
    const refresh = () => set(diary.read(false));
    document.addEventListener("close", refresh, true);
    return () => document.removeEventListener("close", refresh, true);
  }, [diary]);
  return (
    <div className="seaPage">
      <small>Private · This browser</small>
      <h1>My journal</h1>
      {resume && (
        <a href={`#swim-${resume}`} className="questionTile resumeCard">
          <Poster id={resume} />
          <strong>
            <Waves />
            Resume {waters.find((w) => w.id === resume)?.region}
            <ArrowRight />
          </strong>
        </a>
      )}
      <div className="seaLinks">
        <button type="button" onClick={() => open()}>
          <BookOpen />
          Read journal
        </button>
        <button type="button" onClick={album}>
          <Images />
          Photo album
        </button>
        <a href="?view=notebook">Research notebook</a>
      </div>
      {diary.warning && <p role="alert">{diary.warning}</p>}
      {chapters.length ? (
        <div className="seaGrid">
          {chapters.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() => open(c.id)}
              className="chapterCard"
            >
              <small>
                {c.synthetic ? "Practice · " : ""}
                {new Date(c.started).toLocaleDateString()}
              </small>
              <strong>{heading(c)}</strong>
              <span>
                {c.notes.slice(0, 90) || `${c.entries.length} entries`}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <h2>Your first page awaits</h2>
          <p>Keep a discovery or take a photo on a dive.</p>
          <a className="mint" href="#swim-lagoon">
            Dive into the Maldives <ArrowRight />
          </a>
        </>
      )}
    </div>
  );
}
