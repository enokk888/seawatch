import { createContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  Satellite,
  X,
} from "lucide-react";
import {
  fetchTracks,
  fetchListening,
  type Fix,
  type Series,
} from "../../../../packages/contracts/tracks";
import { credits } from "../../../../packages/contracts";
import {
  elapsed,
  errors,
  gapAfter,
  position,
  trackCredit,
  trackNote,
  paper,
  dataLink,
} from "../../../../packages/science/tracks";
import { decodeGrid } from "../../../../packages/science/world";
import { unzip } from "../life/load";
import type { Diary } from "./diary";
import "./whales.css";

export const OpenTracks = createContext(() => {});
type Props = { diary: Diary };
export function WhaleStudy({ diary, close }: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [listening, switchTo] = useState(false);
  const [series, set] = useState<Series[]>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => {
      d?.close();
    };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetchTracks(diary.synthetic, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) set(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [diary.synthetic, attempt]);
  return createPortal(
    <dialog
      ref={ref}
      className="whaleStudy"
      aria-label="Whale field station"
      onClose={close}
    >
      <header>
        <span>
          {diary.synthetic ? "Synthetic exercise" : "SeaWatch · Field station"}
        </span>
        <button
          type="button"
          aria-label="Close field station"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </header>
      <nav aria-label="Field station views">
        <button
          type="button"
          aria-pressed={!listening}
          onClick={() => switchTo(false)}
        >
          <Satellite />
          Tag tracks
        </button>
        <button
          type="button"
          aria-pressed={listening}
          onClick={() => switchTo(true)}
        >
          <Headphones />
          Hydrophone
        </button>
      </nav>
      {series ? (
        <Tracks diary={diary} series={series} hidden={listening} />
      ) : (
        !listening &&
        (error ? (
          <p role="alert">
            Track release unavailable.{" "}
            <button type="button" onClick={() => retry(attempt + 1)}>
              Retry tracks
            </button>
          </p>
        ) : (
          <p role="status">Verifying tag records…</p>
        ))
      )}
      {listening &&
        (diary.synthetic ? (
          <p>Practice mode · No archive audio is included.</p>
        ) : (
          <Listening />
        ))}
    </dialog>,
    document.body,
  );
}

function Tracks({
  series,
  diary,
  hidden,
}: Props & { series: Series[]; hidden: boolean }) {
  const [id, choose] = useState(0);
  const [i, move] = useState(0);
  const [playing, run] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const [saved, mark] = useState<string[]>([]);
  const { tag, points } = series[id];
  const p = points[i],
    end = i === points.length - 1,
    gap = gapAfter(points, i);
  const next = points[i + 1];
  const key = `${tag}-${i}`;
  const go = (n: number) => {
    run(false);
    move(n);
  };
  useEffect(() => {
    if (!playing) return;
    if (hidden || gap || end) {
      run(false);
      return;
    }
    const timer = window.setTimeout(() => move(i + 1), 850);
    const stop = () => {
      if (document.hidden) run(false);
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [i, playing, hidden, gap, end]);
  return (
    <section hidden={hidden}>
      <h2>Out of the Antarctic</h2>
      <p>
        {diary.synthetic
          ? "Practice tag · Fictional fixes"
          : "Four fin whales tagged near Elephant Island in 2021. Follow their satellite positions one fix at a time."}
      </p>
      <div className="tagChoices">
        {series.map((s, j) => (
          <button
            type="button"
            key={s.tag}
            aria-pressed={j === id}
            onClick={() => {
              choose(j);
              go(0);
            }}
          >
            {s.tag}
          </button>
        ))}
      </div>
      <div className="tagGrid" ref={grid}>
        <div>
          <TagMap points={points} index={i} practice={diary.synthetic} />
          <div className="tagLegend">
            <span>● Selected fix</span>
            <span>● Earlier</span>
            <span>○ Later</span>
          </div>
        </div>
        <div className="tagPanel">
          <div className="tagStamp" aria-live={playing ? "off" : "polite"}>
            <small>
              PTT {tag} · Fix {i + 1} of {points.length}
            </small>
            <strong>{p.date.replace("T", " · ")}</strong>
            <span>{position(p)}</span>
          </div>
          <input
            aria-label="Selected fix"
            type="range"
            min={0}
            max={points.length - 1}
            value={i}
            onChange={(e) => go(Number(e.target.value))}
          />
          <div className="tagControls">
            <button
              type="button"
              aria-label="Previous fix"
              disabled={!i}
              onClick={() => go(i - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className="tagPrimary"
              onClick={() => {
                if (!playing && window.matchMedia("(max-width:700px)").matches)
                  grid.current?.scrollIntoView({ block: "start" });
                if (gap) {
                  go(i + 1);
                  return;
                }
                if (end) move(0);
                run(!playing);
              }}
            >
              {playing ? <Pause /> : <Play />}
              {gap
                ? "Skip gap"
                : end
                  ? "Replay"
                  : playing
                    ? "Pause"
                    : "Follow tag"}
            </button>
            <button
              type="button"
              aria-label="Next fix"
              disabled={end}
              onClick={() => go(i + 1)}
            >
              <ChevronRight />
            </button>
          </div>
          <p className="tagGap" data-alert={gap || end}>
            {end
              ? "Last selected fix. The whale’s destination is unknown."
              : gap
                ? `Gap · ${Math.floor(elapsed(p, next) / 60)} h ${elapsed(p, next) % 60} min between selected fixes. The route is unknown.`
                : "Playback steps through fixes at equal intervals. Gaps over 18 hours pause the sequence."}
          </p>
          <div className="tagJumps">
            <button type="button" onClick={() => go(0)}>
              First fix
            </button>
            <button type="button" onClick={() => go(points.length - 1)}>
              Last fix
            </button>
          </div>
          <p>
            Argos class {p.quality} · Estimated error {errors[p.quality]} before
            rounding. Coordinates rounded to 0.1°. Time zone unspecified.
          </p>
          <button
            type="button"
            disabled={saved.includes(key)}
            onClick={() => {
              const evidence = trackNote(tag, p, diary.synthetic);
              diary.record({
                kind: "regional",
                region: "Southern Ocean",
                label: `Fin whale · ${tag} · ${evidence.date}`,
                evidence,
              });
              if (!diary.warning) mark([...saved, key]);
            }}
          >
            <BookOpen />
            {saved.includes(key) ? "Saved in journal" : "Save to journal"}
          </button>
          {diary.warning && <p role="alert">{diary.warning}</p>}
        </div>
      </div>
      <details>
        <summary>How were the positions selected?</summary>
        <p>
          PTT is the tag identifier. Each dot represents a satellite location
          estimate. Positions can overlap. Travel between them is unknown. The
          illustrated pod and its calls are separate from these records.
        </p>
        {!diary.synthetic && (
          <>
            <p>
              Of 1,324 transmissions, we set aside 934 in classes A, B and 0.
              For each tag we kept the highest class in each six-hour window,
              earliest on ties. That left 96 fixes and set aside another 294. A
              gap over 18 hours can reflect this selection. It does not prove
              signal loss.
            </p>
            <p>
              Class 3 has the smallest estimated error. These ranges come from
              the data guide. Actual errors can be larger. A short track cannot
              establish where the animal went next.
            </p>
            <p>
              <a href={dataLink} target="_blank" rel="noreferrer">
                {trackCredit} ↗
              </a>
            </p>
            <p>
              <a href={paper} target="_blank" rel="noreferrer">
                Read the migration study ↗
              </a>
            </p>
            <p>
              Relief · {credits.terrain}. Quarter-degree samples, shaded for
              context. North up. Unsuitable for navigation.
            </p>
          </>
        )}
      </details>
    </section>
  );
}

const x = (lon: number) => (lon + 86) * 12,
  y = (lat: number) => (-45 - lat) * 20;
function TagMap({
  points,
  index,
  practice,
}: {
  points: Fix[];
  index: number;
  practice: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [missing, fail] = useState(false);
  useEffect(() => {
    if (practice) return;
    let active = true;
    unzip(
      "32e7be076aca7f2738b1c89851aa3f2120dbfba688cab23c9b01b3b7e8e7fba7.bin",
    )
      .then((r) => r.arrayBuffer())
      .then((buffer) => {
        const ctx = ref.current?.getContext("2d");
        if (!active || !ctx) return;
        const { z } = decodeGrid(buffer);
        const img = ctx.createImageData(432, 380);
        function height(u: number, v: number) {
          const a = (94 + u / 12) * 4 - 30.5 / 60,
            b = (45 - v / 20) * 4 - 30.5 / 60;
          const j = Math.floor(a) + Math.floor(b) * 1440;
          const t = a % 1,
            r = b % 1;
          return (
            (z[j] * (1 - t) + z[j + 1] * t) * (1 - r) +
            (z[j + 1440] * (1 - t) + z[j + 1441] * t) * r
          );
        }
        for (let v = 0; v < 380; v++)
          for (let u = 0; u < 432; u++) {
            const h = height(u, v),
              light = Math.max(
                -28,
                Math.min(30, (h - height(u - 1, v - 1)) * 0.065),
              );
            const t = Math.max(0, 1 + h / 5500);
            const color =
              h > 0 ? [92, 129, 130] : [3 + t * 12, 23 + t * 71, 48 + t * 69];
            img.data.set(
              [...color.map((c) => c + light), 255],
              (v * 432 + u) * 4,
            );
          }
        ctx.putImageData(img, 0, 0);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [practice]);
  const p = points[index];
  return (
    <div className="tagChart">
      <canvas width="432" height="380" ref={ref} />
      <svg
        viewBox="0 0 432 380"
        role="img"
        aria-label={`North up · ${position(p)} · Fix ${index + 1}`}
      >
        {[-80, -70, -60].map((l) => (
          <g key={l}>
            <path d={`M${x(l)} 0v380`} />
            <text x={x(l) + 3} y={17}>
              {-l}° W
            </text>
          </g>
        ))}
        {[-50, -55, -60].map((l) => (
          <g key={l}>
            <path d={`M0 ${y(l)}h432`} />
            <text x={9} y={y(l) - 6}>
              {-l}° S
            </text>
          </g>
        ))}
        {!practice && (
          <>
            <text x={30} y={162}>
              South Pacific
            </text>
            <text x={148} y={268}>
              Drake Passage
            </text>
            <text x={262} y={357}>
              Elephant Island
            </text>
          </>
        )}
        {points.map((q, j) => (
          <circle
            key={q.date}
            cx={x(q.lon)}
            cy={y(q.lat)}
            r="3"
            stroke={j < index ? "#72ffe1" : "#d2e8ff90"}
            fill={j < index ? "#72ffe1" : "#032439"}
          />
        ))}
        <g transform={`translate(${x(p.lon)} ${y(p.lat)})`}>
          <circle r="14" fill="#ffb45255" stroke="#ffe2af" />
          <circle r="6" fill="#ffc16b" stroke="#071a2a" strokeWidth="2" />
        </g>
      </svg>
      {missing && <small>Relief unavailable</small>}
    </div>
  );
}
type AudioData = Awaited<ReturnType<typeof fetchListening>>;
function Listening() {
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [data, set] = useState<AudioData>();
  useEffect(() => {
    const controller = new AbortController();
    fetchListening(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) set(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [attempt]);
  return (
    <section>
      <h2>Listen off Vancouver Island</h2>
      <p>
        This recording comes from the North Pacific in 2020. No sound here has
        been attributed to the tagged fin whales. The simulated soundtrack is
        off.
      </p>
      {failed ? (
        <p role="alert">
          Recording unavailable. No substitute audio will play. Ocean Networks
          Canada · DORI-ONC · Folger Deep · CC BY 4.0.{" "}
          <button
            type="button"
            onClick={() => {
              set(undefined);
              fail(false);
              retry(attempt + 1);
            }}
          >
            Retry recording
          </button>
        </p>
      ) : data ? (
        <Player data={data} error={() => fail(true)} />
      ) : (
        <p role="status">Checking recording and licence…</p>
      )}
    </section>
  );
}

function Player({
  data: { station, bytes },
  error,
}: {
  data: AudioData;
  error: () => void;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [progress, seek] = useState(0);
  const { clip } = station;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const url = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
    el.volume = 0.35;
    el.src = url;
    const pause = () => {
      if (document.hidden) el.pause();
    };
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      el.pause();
      URL.revokeObjectURL(url);
    };
  }, [bytes]);
  const [peaks] = useState(() => {
    const samples = new Int16Array(bytes, 44);
    return Array.from({ length: 180 }, (_, j) => {
      let peak = 0;
      for (let i = j * 2000; i < (j + 1) * 2000; i++)
        peak = Math.max(peak, Math.abs(samples[i]));
      return Math.max(0.8, (peak / 32768) * 56);
    });
  });
  return (
    <>
      <div className="tagAudio">
        <small>
          {station.name} · {station.depth} m · {clip.seconds} s
        </small>
        <h3>9 March 2020 · 18:15:13.239 UTC</h3>
        <svg
          viewBox="0 0 540 120"
          aria-label="Peak amplitude of the excerpt"
          role="img"
        >
          {peaks.map((h, i) => (
            <line
              key={String(i * 2000)}
              x1={i * 3 + 1}
              x2={i * 3 + 1}
              y1={60 - h}
              y2={60 + h}
              strokeWidth="2"
              stroke={i / 180 < progress ? "#ffbd68" : "#7debdc"}
            />
          ))}
        </svg>
        <audio
          ref={ref}
          muted
          controls
          aria-label="Folger Deep hydrophone recording"
          onError={error}
          onTimeUpdate={(e) => seek(e.currentTarget.currentTime / clip.seconds)}
        >
          <track
            kind="captions"
            srcLang="en"
            label="Listening notes"
            src="data:text/vtt,WEBVTT%0A%0A00%3A00.000%20--%3E%2000%3A15.000%0AUnderwater%20sound%20with%20a%20sustained%20high%20band."
          />
        </audio>
        <button
          type="button"
          className="tagListen"
          onClick={() => {
            const el = ref.current;
            if (el) {
              el.muted = false;
              void el.play().catch(() => {
                if (ref.current === el) error();
              });
            }
          }}
        >
          <Headphones />
          Listen with sound
        </button>
        <p>{clip.description} Playback level is adjusted for listening.</p>
      </div>
      <p>
        Ocean Networks Canada ·{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href={`https://doi.org/${station.doi}`}
        >
          {station.instrument} ↗
        </a>{" "}
        · Nestor, Yao, Moore &amp; Kanes (2026) ·{" "}
        <a href={clip.source} target="_blank" rel="noreferrer">
          DORI-ONC original ↗
        </a>{" "}
        ·{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
        >
          {clip.license}
        </a>
      </p>
      <p>
        Excerpt begins {clip.offset} seconds into the file. Resampled from{" "}
        {clip.sourceRate / 1000} to 24 kHz with +{clip.gainDb} dB gain.
        Amplitudes do not measure underwater loudness.
      </p>
    </>
  );
}
