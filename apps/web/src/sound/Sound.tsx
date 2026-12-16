import { useEffect, useRef, useState } from "react";
import {
  Waves,
  Globe2,
  AudioLines,
  Share2,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ExternalLink,
  MapPin,
  Headphones,
  FileText,
} from "lucide-react";
import {
  checkWave,
  soundFile,
  soundRelease,
  type Clip,
  type SoundRelease,
  type Station,
} from "../../../../packages/contracts/sound";
import "./sound.css";

async function verified(file: string, signal?: AbortSignal) {
  const response = await fetch(`/sound/${file}`, { signal });
  if (!response.ok) throw Error("Unavailable");
  const bytes = await response.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
  if (digest !== file.split(".")[0]) throw Error("Corrupt sound asset");
  return bytes;
}
export async function sound() {
  const params = new URLSearchParams(location.search);
  const file = soundFile.parse(
    params.has("snapshot")
      ? `${params.get("snapshot")}.json`
      : (
          await (
            await fetch("/sound/latest.json", { cache: "no-store" })
          ).json()
        ).file,
  );
  const release = soundRelease.parse(
    JSON.parse(new TextDecoder().decode(await verified(file))),
  );
  const first = params.has("station")
    ? release.stations.find((s) => s.id === params.get("station"))
    : release.stations[0];
  if (!first) throw Error("Unknown station");
  return <Sound release={release} first={first} snapshot={file.slice(0, -5)} />;
}

function useFile(name: string, type: string, clip?: Clip) {
  const [url, set] = useState<string | null>();
  useEffect(() => {
    let object: string | undefined;
    const controller = new AbortController();
    verified(name, controller.signal)
      .then((bytes) => {
        if (controller.signal.aborted) return;
        if (clip) checkWave(bytes, clip);
        object = URL.createObjectURL(new Blob([bytes], { type }));
        set(object);
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => {
      controller.abort();
      if (object) URL.revokeObjectURL(object);
    };
  }, [name, type, clip]);
  return url;
}
function Player({ clip }: { clip: Clip }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, play] = useState(false),
    [muted, mute] = useState(true),
    [time, seek] = useState(0);
  const [failed, fail] = useState(false),
    [ready, enable] = useState(false);
  const wav = useFile(clip.wav, "audio/wav", clip),
    img = useFile(clip.spectrum, "image/png");
  const [missingImage, mark] = useState(false);
  useEffect(() => {
    const audio = ref.current;
    if (!audio) return;
    audio.volume = 0.3;
    return () => {
      audio.pause();
      audio.muted = true;
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      if (ref.current) seek(ref.current.currentTime);
    }, 50);
    return () => window.clearInterval(id);
  }, [playing]);
  const unavailable = wav === null || failed;
  const enabled = ready && !unavailable;
  const toggle = () => {
    const audio = ref.current;
    if (!audio || !enabled) return;
    if (!audio.paused) audio.pause();
    else {
      audio.playbackRate = 1;
      audio.play().catch((e) => {
        if (e.name !== "AbortError") fail(true);
      });
    }
  };
  return (
    <>
      <div className="acTime">
        <span>
          {clip.start.slice(0, 10)} · {clip.start.slice(11, -1)} UTC
        </span>
        <b>15 s · 1×</b>
      </div>
      <div className="acSpec">
        <div aria-hidden="true">
          <span>12 kHz</span>
          <span>6</span>
          <span>0</span>
        </div>
        <div className="acPlot">
          {img && !missingImage ? (
            <img
              src={img}
              onError={() => mark(true)}
              alt={`Spectrogram, time runs left to right. ${clip.description}`}
            />
          ) : (
            <span>
              {img === null || missingImage
                ? "Spectrogram unavailable"
                : "Loading spectrum…"}
            </span>
          )}
          <i style={{ left: `${(time / clip.seconds) * 100}%` }} />
        </div>
        <input
          type="range"
          min="0"
          max={clip.seconds}
          step=".1"
          value={time}
          aria-label="Recording position"
          aria-valuetext={`${time.toFixed(1)} seconds`}
          disabled={!enabled}
          onChange={(e) => {
            const t = Number(e.target.value);
            if (ref.current) ref.current.currentTime = t;
            seek(t);
          }}
        />
      </div>
      <div className="acKey">
        <span>0 s</span>
        <span>5</span>
        <span>10</span>
        <span>15 s</span>
      </div>
      <audio
        ref={ref}
        src={wav || undefined}
        muted={muted}
        preload="auto"
        aria-describedby="clipDescription"
        onError={() => fail(true)}
        onLoadedMetadata={(e) => {
          if (e.currentTarget.duration !== clip.seconds) fail(true);
          else enable(true);
        }}
        onPlay={() => play(true)}
        onPause={() => play(false)}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onEnded={() => {
          play(false);
          seek(clip.seconds);
        }}
      >
        <track
          kind="captions"
          srcLang="en"
          label="Sound description"
          src={`data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT\n\n00:00:00.000 --> 00:00:15.000\n${clip.description}\n`)}`}
        />
      </audio>
      <div className="acControls">
        <button
          className="acPlay"
          type="button"
          disabled={!enabled}
          onClick={toggle}
        >
          {playing ? <Pause /> : <Play />}
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" disabled={!enabled} onClick={() => mute(!muted)}>
          {muted ? <VolumeX /> : <Volume2 />}
          {muted ? "Unmute" : "Mute"}
        </button>
        <code>{time.toFixed(1)} / 15 s</code>
      </div>
      <p role="status" className={unavailable ? "warning" : "acStatus"}>
        {unavailable
          ? "Audio unavailable. The station record and source links are still available."
          : !ready
            ? "Checking audio…"
            : muted
              ? "Muted · Unmute to hear the recording."
              : "Sound on · Original speed"}
      </p>
      <p id="clipDescription" className="acDescribe">
        {clip.description}
      </p>
      <div className="acSpectrumKey">
        Fainter <i /> Stronger · relative to clip peak
      </div>
    </>
  );
}
function Evidence({
  station: s,
  revision,
}: {
  station: Station;
  revision: string;
}) {
  const c = s.clip;
  return (
    <div className="acEvidence">
      <div className="acEyebrow">
        <MapPin /> {s.lat.toFixed(5)}° N · {Math.abs(s.lon).toFixed(5)}° W
      </div>
      <h2 aria-live="polite">{s.name}</h2>
      <p>
        {s.instrument} ·{" "}
        {s.depth === null
          ? "Depth unreported"
          : `${s.depth.toLocaleString("en-US")} m`}
      </p>
      {c ? (
        <Player clip={c} />
      ) : (
        <div className="acEmpty">
          <FileText />
          <h3>Station metadata only</h3>
          <p>
            This deployment has no verified audio excerpt in this release. Open
            the ONC record for instrument details.
          </p>
        </div>
      )}
      <div className="acCredit">
        <a href={`https://doi.org/${s.doi}`}>
          Ocean Networks Canada · Deployment <ExternalLink />
        </a>
        <small>
          Deployed {s.deployed} · {s.doi}
        </small>
        {c && (
          <>
            <a
              href={`https://huggingface.co/datasets/DORI-SRKW/DORI-ONC/tree/${revision}`}
            >
              DORI-ONC · Nestor et al. (2026) <ExternalLink />
            </a>
            <small>
              Excerpt adapted under{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>{" "}
              · <a href={c.source}>Original FLAC</a>
            </small>
            <details>
              <summary>Recording & processing</summary>
              <p>
                {c.original} · +{c.offset} s · {c.sourceRate / 1000} kHz mono.
                UTC uses the file timestamp and excerpt offset.
              </p>
              <p>
                SeaWatch applies a 25 Hz high-pass filter, resamples to 24 kHz
                mono, fades the edges and adjusts the peak level ({c.gainDb} dB
                gain). The spectrum uses a 512-sample Hann window every 10 ms.
                Colours cover −80 to 0 dB relative to this clip’s maximum.
              </p>
              <p>
                Packet times are continuous in the file. Instrument gaps before
                archiving are unknown. Levels are uncalibrated. No species
                identification is implied.
              </p>
              <small>FLAC SHA-256 · {c.sha256}</small>
            </details>
          </>
        )}
      </div>
    </div>
  );
}
function Sound({
  release,
  first,
  snapshot,
}: {
  release: SoundRelease;
  first: Station;
  snapshot: string;
}) {
  const [station, select] = useState(first),
    [copied, copy] = useState(false);
  const detail = useRef<HTMLElement>(null);
  function choose(s: Station) {
    select(s);
    if (matchMedia("(max-width:800px)").matches)
      requestAnimationFrame(() => {
        detail.current?.focus({ preventScroll: true });
        detail.current?.scrollIntoView({ block: "start" });
      });
  }
  const coast = useFile(release.coast, "image/jpeg");
  const [mapError, mark] = useState(false);
  useEffect(() => {
    document.title = `SeaWatch · ${station.name}`;
    history.replaceState(
      null,
      "",
      `?view=sound&snapshot=${snapshot}&station=${station.id}`,
    );
    copy(false);
  }, [station, snapshot]);
  return (
    <div className="acoustic">
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <a href={`?explore=world&at=${station.lat},${station.lon}`}>
          <Globe2 />
          World
        </a>
        <button
          type="button"
          className="share"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.href);
              copy(true);
            } catch {
              window.prompt("Copy sound map link", location.href);
            }
          }}
        >
          <Share2 />
          {copied ? "Copied" : "Share"}
        </button>
      </header>
      <main>
        <div className="acIntro">
          <div className="acEyebrow">
            <AudioLines /> Northeast Pacific · British Columbia
          </div>
          <h1>Ocean sound map</h1>
          <p>
            Choose a hydrophone to explore its archived sound. Each recording
            starts muted.
          </p>
          {release.synthetic && (
            <strong className="warning">Synthetic demo data</strong>
          )}
        </div>
        <div className="acLayout">
          <section aria-label="Hydrophone stations">
            <div className="acCoast">
              {coast && !mapError ? (
                <>
                  <img
                    alt="Vancouver Island and the surrounding Pacific shelf"
                    src={coast}
                    onError={() => mark(true)}
                  />
                  {release.stations.map((s, i) => (
                    <button
                      type="button"
                      key={s.id}
                      aria-label={`${i + 1} · Map · ${s.name}`}
                      title={s.name}
                      aria-pressed={station === s}
                      onClick={() => choose(s)}
                      style={{
                        left: `${((s.lon + 128) / 5.6) * 100}%`,
                        top: `${((50 - s.lat) / 2.35) * 100}%`,
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <span>GEBCO 2026 · North up</span>
                </>
              ) : (
                <p>
                  {coast === null || mapError
                    ? "Map unavailable. Choose a station below."
                    : "Loading map…"}
                </p>
              )}
            </div>
            <div className="acList">
              {release.stations.map((s, i) => (
                <button
                  key={s.id}
                  aria-pressed={s === station}
                  type="button"
                  onClick={() => choose(s)}
                >
                  <b>{i + 1}</b>
                  <span>
                    {s.name}
                    <small>
                      {s.clip ? "15 s excerpt" : "Metadata only"}
                      {s.depth !== null
                        ? ` · ${s.depth.toLocaleString("en-US")} m`
                        : ""}
                    </small>
                  </span>
                  {s.clip ? <Headphones /> : <FileText />}
                </button>
              ))}
            </div>
            <p className="acNote">
              Pins show instrument locations. Sound sources may be distant.{" "}
              <a href="https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa">
                GEBCO_2026 Grid
              </a>{" "}
              · For research only. Unsuitable for navigation.
            </p>
          </section>
          <section tabIndex={-1} ref={detail} aria-label="Selected recording">
            <Evidence
              key={station.id}
              station={station}
              revision={release.revision}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
