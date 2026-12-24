import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, LocateFixed, Play, Pause, Ship } from "lucide-react";
import {
  vega,
  vegaProfile,
  profiles,
  type Profile,
} from "../../../../packages/contracts/voyages";
import { caladu } from "../../../../packages/contracts/expedition";
import { events } from "../../../../packages/science/expedition";
import {
  missions,
  pairs,
  timeline,
} from "../../../../packages/science/voyages";
import { frame, pin, type Camera } from "../../../../packages/science/orbit";
import { crossing } from "../../../../packages/science/biomes";
import type { Release } from "../notebook/capture";
import { Thumb } from "./ExpeditionArchive";
import { OceanCinema } from "./OceanCinema";
import "./voyages.css";

type Viewer = {
  blocked: boolean;
  showFilm: (cut: number, second: number, site: number) => void;
};
type Props = Viewer & {
  cinema: boolean;
  pack: Release;
  camera: Camera;
  move: (p: Camera) => void;
  size: { w: number; h: number };
  ready: boolean;
};
export function Voyages({
  cinema,
  pack,
  camera,
  move,
  size,
  ready,
  ...viewer
}: Props) {
  const [compare, toggle] = useState(cinema && !pack.synthetic);
  const [pair, setPair] = useState(() =>
    cinema && new URLSearchParams(location.search).get("pair") === "pacific"
      ? 1
      : 0,
  );
  const sitesInView: readonly number[] = pairs[pair].sites;
  const [site, select] = useState(() =>
    cinema && !pack.synthetic
      ? new URLSearchParams(location.search).get("film") === vega
        ? 2
        : sitesInView[0]
      : 0,
  );
  const [baja, loadBaja] = useState<Profile | null>();
  const needBaja = (compare && sitesInView.includes(2)) || site === 2;
  useEffect(() => {
    if (!needBaja || pack.synthetic || baja !== undefined) return;
    const c = new AbortController();
    vegaProfile(c.signal)
      .then((p) => {
        if (!c.signal.aborted) loadBaja(p);
      })
      .catch(() => {
        if (!c.signal.aborted) loadBaja(null);
      });
    return () => c.abort();
  }, [needBaja, baja, pack.synthetic]);
  const [focus, center] = useState(0);
  const [attempt, retry] = useState(0);
  const [data, set] = useState<Profile[] | null>();
  const surveys = useMemo(
    () => (pack.synthetic ? [] : events(pack.rows)),
    [pack],
  );
  const [id, pick] = useState<string>();
  const event =
    surveys.find((e) => e.id === id) ??
    surveys.find((e) => e.dive === caladu.dive) ??
    surveys[0];
  const sites = useMemo(
    () =>
      pack.synthetic
        ? missions.slice(0, 2)
        : event
          ? [
              ...missions,
              {
                name: "Lacaze-Duthiers",
                lat: Math.round(event.centre.lat * 10) / 10,
                lon: Math.round(event.centre.lon * 10) / 10,
              },
            ]
          : [...missions],
    [event, pack.synthetic],
  );
  const target = sites[site];
  const selected = site === 2 ? baja : data === null ? null : data?.[site];
  useEffect(() => {
    const controller = new AbortController();
    set(undefined);
    profiles(pack.synthetic, controller.signal)
      .then((p) => {
        if (!controller.signal.aborted) set(p);
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => controller.abort();
  }, [attempt, pack.synthetic]);
  useEffect(() => {
    const start = camera,
      begin = performance.now(),
      reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let handle = 0;
    function tick(now: number) {
      const t = reduce ? 1 : Math.min(1, (now - begin) / 1350);
      move(crossing(start, target, t));
      if (t < 1) handle = requestAnimationFrame(tick);
    }
    tick(begin);
    return () => cancelAnimationFrame(handle);
  }, [target, focus, move]);
  const f = frame(size.w, size.h, camera.zoom);
  return (
    <>
      {ready &&
        sites.map((s, k) => {
          if (compare && !sitesInView.includes(k)) return null;
          const point = pin(f, camera, s);
          return point &&
            point.left > 0 &&
            point.top > 0 &&
            point.left < size.w &&
            point.top < size.h ? (
            <button
              type="button"
              className="voyPin"
              key={s.name}
              aria-label={`Locate ${s.name}`}
              aria-pressed={site === k}
              style={point}
              onClick={() => {
                select(k);
                center(focus + 1);
              }}
            >
              <Ship />
              {site === k && <span>{s.name}</span>}
            </button>
          ) : null;
        })}
      <section
        key={String(compare)}
        className={compare ? "voyCard cinemaCard" : "voyCard"}
        aria-label={compare ? "Ocean cinema" : "Expedition atlas"}
      >
        <div className="voyRow">
          <a href="#world">← Globe</a>
          <span>
            {compare
              ? "Ocean cinema"
              : pack.synthetic
                ? "Synthetic practice"
                : "Expedition atlas"}
          </span>
          <button
            type="button"
            aria-label="Centre selected site"
            onClick={() => center(focus + 1)}
          >
            <LocateFixed />
          </button>
        </div>
        {compare ? (
          <OceanCinema
            pair={pair}
            changePair={(n) => {
              setPair(n);
              select(pairs[n].sites[0]);
              center(focus + 1);
            }}
            selected={site}
            select={(k) => {
              select(k);
              center(focus + 1);
            }}
            profile={(k) => (k === 2 ? baja : data === null ? null : data?.[k])}
            retry={(k) => (k === 2 ? loadBaja(undefined) : retry(attempt + 1))}
            showFilm={viewer.showFilm}
            exit={() => toggle(false)}
          />
        ) : (
          <>
            <h1 tabIndex={-1}>{target.name}</h1>
            {!pack.synthetic && (
              <button
                className="cinemaLink"
                type="button"
                onClick={() => {
                  if (site === 3) {
                    setPair(0);
                    select(1);
                  } else if (!sitesInView.includes(site))
                    setPair(site === 0 ? 1 : 0);
                  toggle(true);
                }}
              >
                Compare ocean dives ↗
              </button>
            )}
            <select
              aria-label="Ship and destination"
              value={site}
              onChange={(e) => select(Number(e.target.value))}
            >
              {sites.map((s, k) => (
                <option key={s.name} value={k}>
                  {k === 3 ? "Thalassa" : "Okeanos Explorer"} · {s.name}
                </option>
              ))}
            </select>
            {site === 3 ? (
              <div>
                <p>CALADU 2021 · {surveys.length} survey dives</p>
                <select
                  aria-label="Survey dive"
                  value={event.id}
                  onChange={(e) => pick(e.target.value)}
                >
                  {surveys.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.date} · {e.dive}
                    </option>
                  ))}
                </select>
                <h2>
                  {event.group.length.toLocaleString("en-US")} survey records
                </h2>
                <p>
                  {event.positive} detections · {event.absence} reported
                  absences · {event.summary.review} for review
                </p>
                <p>
                  {event.vehicles} ·{" "}
                  {event.group.filter((r) => r.depth === null).length} records
                  lack depth. The marker shows the rounded survey centre. No
                  timed route is available.
                </p>
                {event.sequences.map((s) => (
                  <a
                    className="voyLink"
                    key={s.page}
                    href={`${caladu.url}#page=${s.page}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.subject} · report p. {s.page}
                    <ArrowUpRight />
                  </a>
                ))}
                <a
                  className="voyAction"
                  href={
                    "?view=expedition&release=" +
                    pack.revision +
                    "&event=" +
                    encodeURIComponent(event.id)
                  }
                >
                  Explore survey log <ArrowUpRight />
                </a>
                <div className="voyRow">
                  <a href="https://doi.org/10.17600/18001575">Cruise</a>
                  <a href="https://doi.org/10.17882/105454">Survey source</a>
                </div>
              </div>
            ) : selected ? (
              <Dive
                key={site}
                {...viewer}
                site={site}
                p={selected}
                synthetic={pack.synthetic}
              />
            ) : selected === null ? (
              <p role="alert">
                Profile unavailable.{" "}
                <button
                  type="button"
                  onClick={() =>
                    site === 2 ? loadBaja(undefined) : retry(attempt + 1)
                  }
                >
                  Retry profiles
                </button>
              </p>
            ) : (
              <p role="status">Verifying vehicle records…</p>
            )}
          </>
        )}{" "}
      </section>
    </>
  );
}

function Dive({
  site,
  p,
  synthetic,
  blocked,
  showFilm,
}: Viewer & { site: number; p: Profile; synthetic: boolean }) {
  const { stops, end, x, y, path, advance } = useMemo(
    () => timeline(p, site, synthetic),
    [p, site, synthetic],
  );
  const [i, seek] = useState(0);
  const [playing, play] = useState(false);
  const speed = synthetic ? 60 : 600;
  const mission = missions[site];
  const [depth, alt] = p.samples[i];
  const utc = new Date(Date.parse(p.start) + 1000 * i)
    .toISOString()
    .replace("T", " ")
    .replace(/(\.000)?Z$/, " UTC");
  const collection = stops.find((s) => s.i === i)?.collection;
  const clip = stops.find(
    (s) => s.cut !== undefined && i >= s.i && i < s.i + (s.length ?? 0),
  );
  function jump(n: number) {
    play(false);
    seek(n);
  }
  useEffect(() => {
    if (!playing) return;
    if (blocked) {
      play(false);
      return;
    }
    const begin = performance.now(),
      first = i;
    const timer = setInterval(() => {
      const elapsed = Math.floor(((performance.now() - begin) * speed) / 1000);
      const next = advance(first, elapsed);
      seek(next);
      if (next === end || stops.some((s) => s.i === next && next !== first))
        play(false);
    }, 50);
    const pause = () => play(false);
    document.addEventListener("visibilitychange", pause);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [playing, blocked, advance, speed]);
  return (
    <>
      <p className="voyMeta">
        {synthetic ? "Synthetic profile" : `${mission.code} · Deep Discoverer`}
      </p>
      <div className="voyRow">
        <strong>{depth.toFixed(1)} m</strong>
        <small>
          Altitude {alt === null ? "unknown" : `${alt.toFixed(1)} m`}
        </small>
      </div>
      <div className="voyChart">
        <svg
          viewBox="0 0 400 100"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="depthFill" x2="0" y2="1">
              <stop stopColor="#32e7cd" stopOpacity=".4" />
              <stop offset="1" stopColor="#328de7" stopOpacity=".04" />
            </linearGradient>
          </defs>
          <polygon points={`0,0 ${path} 400,0`} fill="url(#depthFill)" />
          <polyline points={path} fill="none" stroke="#73ebd9" />
          {stops.map((s) => (
            <circle
              key={s.i}
              cx={x(s.i)}
              cy={y(s.i)}
              r="4"
              fill={
                s.collection
                  ? "#8beada"
                  : s.cut === undefined
                    ? "white"
                    : "#ffbd72"
              }
            />
          ))}
          <path d={`M${x(i)} 0v100`} stroke="white" strokeDasharray="3 3" />
          <circle cx={x(i)} cy={y(i)} r="5" fill="#062432" stroke="white" />
        </svg>
        <input
          type="range"
          min={0}
          max={end}
          value={i}
          aria-label="Vehicle time"
          aria-valuetext={`${utc} · ${depth} metres`}
          onChange={(e) => jump(Number(e.target.value))}
        />
      </div>
      <div className="voyRow">
        <button
          className="voyPlay"
          type="button"
          onClick={() => {
            if (i === end) seek(0);
            play(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : i === end ? "Replay" : "Play"} {speed}×
        </button>
        <time>{utc}</time>
      </div>
      <div className="voyStops">
        {stops.map((s) => (
          <button
            type="button"
            className={s.cut !== undefined ? "voyClip" : undefined}
            key={s.i}
            aria-pressed={i === s.i || clip === s}
            onClick={() => {
              if (clip === s && s.cut !== undefined) {
                play(false);
                showFilm(s.cut, i - s.i, site);
              } else jump(s.i);
            }}
          >
            {s.cut !== undefined && <Thumb file={p.clips[s.cut].preview} />}
            <span>
              {clip === s ? "Watch " : ""}
              {s.label}
            </span>
          </button>
        ))}
      </div>
      {collection && (
        <aside className="voySample" aria-live="polite">
          <b>Sample depth · {collection.depth.toFixed(1)} m</b>
          <small>{collection.id}</small>
          <p>
            NOAA field identification · {collection.label}. The report lists the
            sample separately from the vehicle reading above. Collection took
            place after all three clips.
          </p>
          <a href={`${mission.report}#page=3`} target="_blank" rel="noreferrer">
            Samples in the dive report ↗
          </a>
        </aside>
      )}
      <p>
        Playback pauses at each marker. Depth follows the vehicle. Altitude is
        the distance above the seabed.
      </p>
      {!synthetic && (
        <>
          <p>{mission.story}</p>
          <small>
            NOAA Office of Ocean Exploration and Research ·{" "}
            {p.start.slice(0, 4)} · 1 Hz · Approximate site
          </small>
          <div className="voyRow">
            <a href={mission.report} target="_blank" rel="noreferrer">
              Dive report ↗
            </a>
            <a href={mission.cruise} target="_blank" rel="noreferrer">
              Archive ↗
            </a>
            <a href={mission.policy} target="_blank" rel="noreferrer">
              CC0 ↗
            </a>
          </div>
        </>
      )}
    </>
  );
}
