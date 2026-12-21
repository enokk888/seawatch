import { useState } from "react";
import { Play, Activity } from "lucide-react";
import type { Profile } from "../../../../packages/contracts/voyages";
import { sequence, scarpChapters } from "../../../../packages/science/footage";
import { missions } from "../../../../packages/science/voyages";
import { Thumb } from "./ExpeditionArchive";

type Props = {
  selected: number;
  select: (site: number) => void;
  profile: (site: number) => Profile | null | undefined;
  retry: (site: number) => void;
  showFilm: (cut: number, second: number, site: number) => void;
  exit: () => void;
};
export function AtlanticCinema({
  selected,
  select,
  profile,
  retry,
  showFilm,
  exit,
}: Props) {
  const [picks, pick] = useState<Record<number, number>>({ 1: 0, 2: 0 });
  const depth = (k: number) => {
    const p = profile(k);
    return p?.samples[p.clips[picks[k]].i][0];
  };
  const a = depth(1),
    b = depth(2);
  return (
    <>
      <h1 tabIndex={-1}>Two Atlantic dives</h1>
      <p className="cinIntro">
        Choose a chapter from each dive to compare the vehicle depths at the
        start of each clip.
      </p>
      {[1, 2].map((k) => {
        const p = profile(k),
          m = missions[k],
          chapters = k === 1 ? sequence : scarpChapters;
        const i = picks[k],
          c = p?.clips[i];
        return (
          <section
            key={m.code}
            className="cinSite"
            aria-label={m.name}
            data-current={selected === k}
          >
            <button
              className="cinPlace"
              type="button"
              aria-pressed={selected === k}
              onClick={() => select(k)}
            >
              {m.name}
              <small>{k === 1 ? "19 Jun" : "11 Nov"} 2018</small>
            </button>
            {p && c ? (
              <>
                <div className="cinFrames">
                  {p.clips.map((clip, j) => (
                    <button
                      type="button"
                      key={clip.i}
                      aria-label={chapters[j].title}
                      aria-pressed={j === i}
                      onClick={() => {
                        pick({ ...picks, [k]: j });
                        select(k);
                      }}
                    >
                      <Thumb file={clip.preview} />
                      <span>{chapters[j].title}</span>
                    </button>
                  ))}
                </div>
                <div className="cinRead">
                  <div>
                    <b>{depth(k)?.toFixed(1)} m</b>
                    <time>
                      {new Date(Date.parse(p.start) + 1000 * c.i)
                        .toISOString()
                        .slice(11, 19)}{" "}
                      UTC
                    </time>
                  </div>
                  <button
                    className="cinWatch"
                    type="button"
                    aria-label={`Watch ${chapters[i].title}`}
                    onClick={() => {
                      select(k);
                      showFilm(i, 0, k);
                    }}
                  >
                    <Play />
                    Watch
                  </button>
                </div>
                <div className="cinScale" aria-hidden="true">
                  <div style={{ width: `${(depth(k) ?? 0) / 35}%` }} />
                </div>
              </>
            ) : p === null ? (
              <p role="alert">
                Film records unavailable.{" "}
                <button type="button" onClick={() => retry(k)}>
                  Retry {m.name}
                </button>
              </p>
            ) : (
              <p role="status">Checking dive records…</p>
            )}
          </section>
        );
      })}
      {a !== undefined && b !== undefined && (
        <p className="cinDiff" aria-live="polite">
          The vehicle was <b>{(b - a).toFixed(1)} m deeper</b> at Vega Baja.
        </p>
      )}
      <small>
        NOAA · Deep Discoverer · Approximate timing. Previews show second 16.
        These excerpts cannot establish how common an animal is.
      </small>
      <button type="button" className="voyAction" onClick={exit}>
        <Activity />
        Explore {missions[selected].name} profile
      </button>
    </>
  );
}
