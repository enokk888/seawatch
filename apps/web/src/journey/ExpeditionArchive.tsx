import { stetson } from "../../../../packages/contracts/voyages";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  X,
} from "lucide-react";
import {
  fetchArchive,
  type Archive,
} from "../../../../packages/contracts/footage";
import { verifiedBytes } from "../../../../packages/contracts/download";
import {
  atlantic,
  chapters,
  credit,
  cruise,
  filmNote,
  limits,
  policy,
  report,
  timestamp,
} from "../../../../packages/science/footage";
import type { Diary } from "./diary";
import "./footage.css";

type Props = { diary: Diary; release: string };
export function ExpeditionArchive({
  close,
  ...props
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [data, set] = useState<Archive>();
  const [attempt, retry] = useState(0);
  const [failed, fail] = useState(false);
  const practice = props.diary.synthetic;
  const mesa =
    !practice && new URLSearchParams(location.search).get("film") === stetson;
  const source = mesa ? atlantic : { cruise, policy, report, credit };
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetchArchive(practice, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) set(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [attempt, practice]);
  return createPortal(
    <dialog
      className="rov"
      data-documentary={!practice}
      ref={ref}
      aria-label="Expedition archive"
      onClose={close}
    >
      {!practice && (
        <div className="rovSlate" aria-hidden="true">
          <span>NOAA · Expedition film</span>
          <strong>{mesa ? "Blake Plateau" : "Southern Marianas"}</strong>
          <span>Deep Discoverer · {mesa ? "19 June 2018" : "2 May 2016"}</span>
        </div>
      )}
      <div className="rovBar">
        <span>
          <Clapperboard /> Expedition archive
        </span>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close expedition archive"
        >
          <X />
        </button>
      </div>
      <div className="rovInner">
        <h2>
          {practice
            ? "Synthetic exercise"
            : mesa
              ? "Stetson Mesa South"
              : "Vents of the Southern Marianas"}
        </h2>
        <p>
          {practice
            ? "Practice timeline · No archive footage"
            : mesa
              ? "NOAA · Atlantic Ocean · ROV Deep Discoverer · Dive 05 · 19 June 2018 UTC · Silent"
              : "NOAA · ROV Deep Discoverer · Dive 11 · 2 May 2016 UTC · Silent"}
        </p>
        {data ? (
          <Screen {...props} data={data} />
        ) : failed ? (
          <p role="alert">
            This archive release is unavailable.{" "}
            <button type="button" onClick={() => retry(attempt + 1)}>
              Retry archive
            </button>
          </p>
        ) : (
          <p role="status">Checking the dive record…</p>
        )}
        {!practice && (
          <details>
            <summary>Sources, timing and reuse</summary>
            {mesa ? (
              <p>
                The MP4 has no embedded timecode. Two separately archived NOAA
                images from 15:39:01 and 15:39:20 UTC matched frames within a
                second of the filename clock. {atlantic.limits}
              </p>
            ) : (
              <>
                <p>
                  The team explored New Hydrothermal Vent Field 2 on the Mariana
                  back-arc. Dive 11 began on 1 May UTC and continued into 2 May.
                  The three excerpts are separate moments, shown by topic.
                </p>
                <p>
                  {limits} We matched the timestamp in each original filename to
                  the 1 Hz vehicle track and checked the camera timecode to
                  within one second. On-screen measurements are approximate.
                </p>
              </>
            )}
            <p>{source.credit}</p>
            <div className="rovLinks">
              <a href={source.cruise} target="_blank" rel="noreferrer">
                Cruise data ↗
              </a>
              <a href={source.report} target="_blank" rel="noreferrer">
                Dive report (PDF) ↗
              </a>
              <a href={source.policy} target="_blank" rel="noreferrer">
                Reuse terms ↗
              </a>
            </div>
            <p>
              ROVHD · 640 × 360 · Each 30-second excerpt was transcoded to VP9
              at 30 fps. Audio removed. Preview stills come from second 16.
            </p>
          </details>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

function useAsset(file: string | null, attempt = 0) {
  const [src, set] = useState<string>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (!file) return;
    const controller = new AbortController();
    let url: string | undefined;
    set(undefined);
    fail(false);
    verifiedBytes(`/footage/${file}`, controller.signal)
      .then((bytes) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(
          new Blob([bytes], {
            type: file.endsWith(".jpg") ? "image/jpeg" : "video/webm",
          }),
        );
        set(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, attempt]);
  return { src, failed };
}

export function Thumb({ file }: { file: string | null }) {
  const { src } = useAsset(file);
  return src ? <img src={src} alt="" /> : <Clapperboard />;
}

function Reference({
  image,
  second,
  active,
  open,
}: {
  image: string;
  second: number;
  active?: string;
  open: (src: string) => void;
}) {
  const { src, failed } = useAsset(image);
  return (
    <button
      type="button"
      disabled={!src}
      aria-pressed={!!src && active === src}
      onClick={() => src && open(src)}
    >
      {src && <img src={src} alt="" />}
      <span>
        {failed ? "Photo unavailable" : second === 5 ? "Wide view" : "Close-up"}
        <small>15:39:{second === 5 ? "01" : "20"} UTC</small>
      </span>
    </button>
  );
}
function Photo({ src, back }: { src: string; back: () => void }) {
  return (
    <button
      className="rovStill"
      type="button"
      onClick={back}
      aria-label="Return to film"
    >
      <img src={src} alt="NOAA ROVHD still of the urchin" />
      <span>NOAA photograph · Return to film</span>
    </button>
  );
}

function Screen({ data, ...props }: Props & { data: Archive }) {
  const [target] = useState(() => {
    const params = new URLSearchParams(location.search);
    const index = Number(params.get("cut") ?? 0),
      second = Number(params.get("second") ?? 0);
    if (
      !Number.isInteger(index) ||
      !data.items[index] ||
      !Number.isInteger(second) ||
      second < 0 ||
      second >= 30
    )
      return null;
    return { index, second };
  });
  const [choice, choose] = useState(target);
  const [saved, mark] = useState<string[]>([]);
  if (!choice)
    return (
      <p role="alert">
        This clip or second is outside the archive.{" "}
        <button type="button" onClick={() => choose({ index: 0, second: 0 })}>
          Browse clips
        </button>
      </p>
    );
  return (
    <>
      {data.items.length > 1 && (
        <div className="rovChoices">
          {data.items.map((c, i) => (
            <button
              type="button"
              aria-pressed={i === choice.index}
              key={c.name}
              onClick={() => {
                if (i !== choice.index) choose({ index: i, second: 0 });
              }}
            >
              <Thumb file={c.preview} />
              <span>
                {data.synthetic ? c.name : chapters[i].title}
                <small>{c.start.slice(11, 19)} UTC</small>
              </span>
            </button>
          ))}
        </div>
      )}
      <Excerpt
        saved={saved}
        mark={(key) => mark([...saved, key])}
        {...props}
        data={data}
        key={choice.index}
        index={choice.index}
        start={choice.second}
      />
    </>
  );
}

function Excerpt({
  data,
  diary,
  release,
  index,
  start,
  saved,
  mark,
}: Props & {
  data: Archive;
  index: number;
  start: number;
  saved: string[];
  mark: (key: string) => void;
}) {
  const mesa = data.revision === stetson;
  const cut = data.items[index],
    chapter = mesa ? atlantic : chapters[index];
  const [attempt, retry] = useState(0);
  const { src, failed } = useAsset(cut.file, attempt);
  const ref = useRef<HTMLVideoElement>(null);
  const [decoded, ready] = useState(false);
  const [broken, block] = useState(false);
  const [second, select] = useState(start);
  const [photo, showPhoto] = useState<string>();

  const [depth, alt] = cut.samples[second];
  const available = data.synthetic || (decoded && !broken && !failed);
  const seek = (i: number) => {
    showPhoto(undefined);
    const el = ref.current;
    if (el) {
      el.pause();
      el.currentTime = i;
    }
    select(i);
  };
  useEffect(() => {
    const el = ref.current;
    const stop = () => {
      if (document.hidden) el?.pause();
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      el?.pause();
    };
  }, [src]);
  function save() {
    const el = ref.current;
    el?.pause();
    const at = el ? Math.min(29, Math.floor(el.currentTime)) : second;
    const evidence = filmNote(data, index, at, release);
    diary.record({
      kind: "footage",
      label: `${evidence.title} · ${evidence.date}`,
      region: data.synthetic
        ? "Practice"
        : mesa
          ? "Blake Plateau"
          : "Southern Marianas",
      evidence,
    });
    if (!diary.warning) mark(`${index}-${at}`);
  }
  return (
    <>
      <div className="rovLayout">
        <div>
          <div className="rovPlayer">
            {data.synthetic ? (
              <div className="rovPractice">
                <Clapperboard />
                Practice · telemetry only
              </div>
            ) : failed || broken ? (
              <div role="alert">
                Footage unavailable. Check the release or WebM support.
                <button
                  type="button"
                  onClick={() => {
                    block(false);
                    retry(attempt + 1);
                  }}
                >
                  Retry footage
                </button>
              </div>
            ) : src ? (
              <video
                ref={ref}
                inert={!!photo}
                key={src}
                aria-label={chapter.title}
                muted
                playsInline
                controls
                preload="auto"
                src={src}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (
                    v.duration !== 30 ||
                    v.videoWidth !== 640 ||
                    v.videoHeight !== 360
                  ) {
                    block(true);
                    ready(false);
                    return;
                  }
                  if (start) v.currentTime = start;
                }}
                onLoadedData={() => ready(true)}
                onTimeUpdate={(e) =>
                  select(Math.min(29, Math.floor(e.currentTarget.currentTime)))
                }
                onError={() => {
                  ready(false);
                  block(true);
                }}
              >
                <track
                  kind="captions"
                  label="Visual description"
                  srcLang="en"
                  src={`data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT\n\n00:00.000 --> 00:30.000\n${chapter.observe}`)}`}
                />
              </video>
            ) : (
              <span role="status">Verifying footage…</span>
            )}
            {photo && (
              <Photo
                key={photo}
                src={photo}
                back={() => showPhoto(undefined)}
              />
            )}
          </div>
          <div className="rovSteps">
            <button
              type="button"
              disabled={!available || !second}
              aria-label="Previous second"
              onClick={() => seek(second - 1)}
            >
              <ChevronLeft />
            </button>
            <label>
              Clip time · 00:{String(second).padStart(2, "0")}
              <input
                type="range"
                min="0"
                max="29"
                aria-label="Inspect second"
                value={second}
                disabled={!available}
                onChange={(e) => seek(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              disabled={!available || second === 29}
              aria-label="Next second"
              onClick={() => seek(second + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          {"references" in data && data.references && (
            <div className="rovPhotos">
              <small>
                Compare NOAA photographs · Select a still to pause at its
                recorded second.
              </small>
              {data.references.map((r) => (
                <Reference
                  key={r.image}
                  {...r}
                  active={photo}
                  open={(url) => {
                    seek(r.second);
                    showPhoto(photo === url ? undefined : url);
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <div className="rovPanel">
          <h3>{data.synthetic ? cut.name : chapter.title}</h3>
          <div className="rovMetrics">
            <span>
              Vehicle depth<b>{depth.toFixed(1)} m</b>
            </span>
            <span>
              Altitude<b>{alt === null ? "Unknown" : `${alt.toFixed(1)} m`}</b>
            </span>
          </div>
          <small>{timestamp(cut, second)} UTC</small>
          <p>
            {mesa
              ? atlantic.limits
              : "Approximate vehicle readings. Altitude is height above the bottom."}
          </p>
          <button
            type="button"
            className="rovSave"
            disabled={!available || saved.includes(`${index}-${second}`)}
            onClick={save}
          >
            <BookOpen />
            {saved.includes(`${index}-${second}`)
              ? "Saved in journal"
              : "Save this moment"}
          </button>
          {diary.warning && <p role="alert">{diary.warning}</p>}
        </div>
      </div>
      {!data.synthetic && (
        <>
          <div className="rovNotes">
            <div>
              <b>What to watch for</b>
              <p>{chapter.observe}</p>
            </div>
            <div>
              <b>From the dive report</b>
              <p>{chapter.context}</p>
            </div>
          </div>
          <p className="rovLimit">
            {mesa ? (
              atlantic.art
            ) : (
              <>
                This Mariana footage comes from a different site than the
                illustrated East Pacific Rise. The dive report describes the
                wider site. It cannot identify every object in the video.
              </>
            )}
          </p>
          <details>
            <summary>Camera file and offset</summary>
            <p>
              {cut.name}
              <br />
              Excerpt starts at +{cut.offset} s · Selected second +
              {cut.offset + second} s
            </p>
            <p>Snapshot · {data.revision}</p>
          </details>
        </>
      )}
    </>
  );
}
