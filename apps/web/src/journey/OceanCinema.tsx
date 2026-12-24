import { useState } from "react";
import { Play, Activity } from "lucide-react";
import type { Profile } from "../../../../packages/contracts/voyages";
import {
  sequence,
  scarpChapters,
  chapters as vents,
} from "../../../../packages/science/footage";
import {
  missions,
  pairs,
  compareDepths,
} from "../../../../packages/science/voyages";
import { Thumb } from "./ExpeditionArchive";

type Props = {
  pair: number;
  changePair: (n: number) => void;
  selected: number;
  select: (site: number) => void;
  profile: (site: number) => Profile | null | undefined;
  retry: (site: number) => void;
  showFilm: (cut: number, second: number, site: number) => void;
  exit: () => void;
};
export function OceanCinema({
  pair,
  changePair,
  selected,
  select,
  profile,
  retry,
  showFilm,
  exit,
}: Props) {
  const [picks, pick] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0 });
  const depth = (k: number) => {
    const p = profile(k);
    return p?.samples[p.clips[picks[k]].i][0];
  };
  const sites = pairs[pair].sites;
  const a = depth(sites[0]),
    b = depth(sites[1]);
  const diff = a === undefined || b === undefined ? null : compareDepths(a, b);
  return (
    <>
      <h1 tabIndex={-1}>
        {pair === 0 ? "Two Atlantic dives" : "Pacific meets Atlantic"}
      </h1>
      <select
        aria-label="Compare expeditions"
        value={pair}
        onChange={(e) => changePair(Number(e.target.value))}
      >
        {pairs.map((choice, j) => (
          <option key={choice.name} value={j}>
            {choice.name}
          </option>
        ))}
      </select>
      <p className="cinIntro">
        Pick a scene from each dive to compare starting vehicle depths.
      </p>
      {sites.map((k) => {
        const p = profile(k),
          m = missions[k],
          chapters = k === 0 ? vents : k === 1 ? sequence : scarpChapters;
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
              <small>
                {k === 0
                  ? "02 May 2016"
                  : k === 1
                    ? "19 Jun 2018"
                    : "11 Nov 2018"}
              </small>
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
      {diff && (
        <p className="cinDiff" aria-live="polite">
          {diff.deeper === null ? (
            "Both clips start at the same vehicle depth."
          ) : (
            <>
              The vehicle was <b>{diff.metres.toFixed(1)} m deeper</b> at{" "}
              {missions[sites[diff.deeper]].name}.
            </>
          )}
        </p>
      )}
      {pair !== 0 && (
        <details className="ventStory">
          <summary>What lived along the chimney?</summary>
          <p>
            Near the hot flow, the dive team saw shrimp and worms. Lower down,
            they found anemones and squat lobsters. These observations describe
            the dive as a whole.
          </p>
          <a href={missions[0].report} target="_blank" rel="noreferrer">
            NOAA dive report ↗
          </a>
          <button
            type="button"
            className="voyAction"
            onClick={() => {
              select(0);
              exit();
            }}
          >
            Find two later samples on the profile
          </button>
        </details>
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
