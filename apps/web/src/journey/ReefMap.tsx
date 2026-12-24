import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Check, Map as MapIcon, Sun, X } from "lucide-react";
import { openReef, type ReefGrid } from "../../../../packages/contracts/reef";
import {
  atlasCredit,
  screen,
  centre,
  habitat,
  mapNote,
  sunAt,
  type Layer,
} from "../../../../packages/science/reef";
import type { Diary } from "./diary";
import "./reefMap.css";

const colors: Record<string, string> = {
  "Coral/Algae": "#fe9677",
  Rock: "#a889cc",
  Rubble: "#68bed5",
  Sand: "#f3d9a1",
  Seagrass: "#61dbae",
  "Microalgal Mats": "#aad057",
  "Inner Reef Flat": "#67d6bb",
  "Outer Reef Flat": "#a8e7d4",
  "Reef Slope": "#548aca",
  "Shallow Lagoon": "#52c9e6",
  "Deep Lagoon": "#4461ae",
  "Back Reef Slope": "#a397dd",
  "Sheltered Reef Slope": "#9dcbff",
  "Reef Crest": "#ffba80",
  "Mapped land": "#948269",
  "Shoreline conflict": "#ff518d",
  "Uncertain shoreline": "#c89e50",
  Unclassified: "#0b3348",
};
type Light = (sun: ReturnType<typeof sunAt>) => void;
export function ReefMap({
  dialog,
  requested,
  diary,
  light,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  requested: boolean;
  diary: Diary;
  light?: Light;
}) {
  const [pack, load] = useState<ReefGrid>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    fail(false);
    openReef(diary.synthetic, controller.signal)
      .then((p) => {
        if (!controller.signal.aborted) load(p);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [attempt, diary, requested]);
  return createPortal(
    <dialog
      className="reefAtlas"
      ref={dialog}
      aria-label="Reef map"
      onPointerUp={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="atlasBody">
        <div className="atlasTop">
          <span>
            <MapIcon />{" "}
            {diary.synthetic ? "Synthetic exercise" : "Maldives · Shallow reef"}
          </span>
          <button
            aria-label="Close reef map"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {pack ? (
          <Reading grid={pack} diary={diary} light={light} />
        ) : failed ? (
          <div role="alert">
            Reef map unavailable. The illustrated dive is still available.
            <button type="button" onClick={() => retry(attempt + 1)}>
              Retry map
            </button>
          </div>
        ) : (
          <p role="status">Opening the reef map…</p>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

function paint(g: ReefGrid, key: Layer) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = g.size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable");
  const image = ctx.createImageData(g.size, g.size);
  const palette = Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [
      name,
      parseInt(value.slice(1), 16),
    ]),
  );
  const examples = new Map<string, number>();
  const distance = (i: number) =>
    Math.hypot((i % g.size) - g.size / 2, Math.floor(i / g.size) - g.size / 2);
  for (let i = 0; i < g.land.length; i++) {
    const name = habitat(g, i, key),
      rgb = palette[name];
    const old = examples.get(name);
    if (old === undefined || distance(i) < distance(old)) examples.set(name, i);
    image.data[i * 4] = rgb >> 16;
    image.data[i * 4 + 1] = (rgb >> 8) & 255;
    image.data[i * 4 + 2] = rgb & 255;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return { canvas, examples };
}
function Reading({
  grid: g,
  diary,
  light,
}: {
  grid: ReefGrid;
  diary: Diary;
  light?: Light;
}) {
  const [key, layer] = useState<Layer>("benthic");
  const [i, select] = useState(g.synthetic ? 1 : 177621);
  const [zoom, scale] = useState(1);
  const [saved, mark] = useState<number[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const n = g.size,
    x = i % n,
    y = Math.floor(i / n);
  const side = n / zoom;
  const origin = (v: number) =>
    Math.max(0, Math.min(n - side, v - Math.floor(side / 2)));
  const left = origin(x),
    up = origin(y);
  const { lat, lon } = centre(g, i);
  const note = mapNote(g, i);
  const map = useMemo(() => paint(g, key), [g, key]);
  const selected = habitat(g, i, key);
  const other = key === "benthic" ? "geomorphic" : "benthic";
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(map.canvas, 0, 0);
    const ids = g[key].ids;
    const id = ids[i];
    if (!id || g.synthetic || g.land[i] !== 80) return;
    ctx.fillStyle = "#ffffff";
    for (let j = 0; j < ids.length; j++) {
      if (
        ids[j] === id &&
        g.land[j] === 80 &&
        (ids[j - 1] !== id ||
          ids[j + 1] !== id ||
          ids[j - n] !== id ||
          ids[j + n] !== id)
      )
        ctx.fillRect(j % n, Math.floor(j / n), 1, 1);
    }
  }, [map, g, key, n, i]);
  const move = (u: number, v: number) =>
    select(
      Math.max(0, Math.min(n - 1, Math.floor(v))) * n +
        Math.max(0, Math.min(n - 1, Math.floor(u))),
    );
  return (
    <>
      <h2>Read the reef</h2>
      <p>
        Pick a patch or a colour. Zoom around the ring. The map and the
        illustrated dive are separate.
      </p>
      <div className="atlasSwitch">
        {(["benthic", "geomorphic"] as const).map((k) => (
          <button
            type="button"
            key={k}
            aria-pressed={key === k}
            onClick={() => layer(k)}
          >
            {k === "benthic" ? "Seabed habitat" : "Reef shape"}
          </button>
        ))}
      </div>
      <div className="atlasSplit">
        <div>
          <div className="atlasWindow">
            <button
              className="atlasPlot"
              aria-label="Inspect map. Use arrows to move, Shift for larger steps."
              type="button"
              onKeyDown={(e) => {
                const step = e.shiftKey ? Math.max(1, Math.round(n / 30)) : 1;
                const delta = {
                  ArrowLeft: [-step, 0],
                  ArrowRight: [step, 0],
                  ArrowUp: [0, -step],
                  ArrowDown: [0, step],
                }[e.key];
                if (delta) {
                  e.preventDefault();
                  move(x + delta[0], y + delta[1]);
                }
              }}
              onClick={(e) => {
                if (!e.detail) return;
                const b = e.currentTarget.getBoundingClientRect();
                move(
                  left + ((e.clientX - b.left) * side) / b.width,
                  up + ((e.clientY - b.top) * side) / b.height,
                );
              }}
            >
              <canvas
                style={{
                  width: `${zoom * 100}%`,
                  height: `${zoom * 100}%`,
                  left: `${(-left / side) * 100}%`,
                  top: `${(-up / side) * 100}%`,
                }}
                width={n}
                height={n}
                ref={canvas}
              />
              <span
                className="atlasRing"
                style={{
                  left: `${((x - left + 0.5) / side) * 100}%`,
                  top: `${((y - up + 0.5) / side) * 100}%`,
                }}
              />
              {!g.synthetic && (
                <>
                  <span className="atlasNorth">↑ N</span>
                  <span className="atlasBar">{500 / zoom} m</span>
                </>
              )}
            </button>
            <div className="atlasZoom">
              <button
                type="button"
                aria-label="Zoom map out"
                disabled={zoom === 1}
                onClick={() => scale(zoom / 2)}
              >
                −
              </button>
              <span>{zoom}×</span>
              <button
                type="button"
                aria-label="Zoom map in"
                disabled={zoom === 4}
                onClick={() => scale(zoom * 2)}
              >
                +
              </button>
            </div>
          </div>
          <div className="atlasCoords">
            {g.synthetic
              ? `Practice cell ${i}`
              : `${lat.toFixed(5)}° N · ${lon.toFixed(5)}° E`}
          </div>
        </div>
        <div className="atlasReading">
          <div aria-live="polite">
            <small>{key === "benthic" ? "Seabed habitat" : "Reef shape"}</small>
            <h3>{selected}</h3>
            {!screen(g, i) && (
              <div>
                {key === "benthic" ? "Shape" : "Bottom"} ·{" "}
                {habitat(g, i, other)}
              </div>
            )}
            <p>
              {g.land[i] !== 80
                ? note.fact
                : selected === "Unclassified"
                  ? "No class supplied for this layer. A gap does not mean bare seabed."
                  : habitat(g, i, "benthic") === "Coral/Algae"
                    ? "Coral and algae share one class. The map can’t tell us how much living coral is here."
                    : "This patch is a satellite classification. Its boundaries are approximate."}
            </p>
          </div>
          <small>
            {g.synthetic ? "Synthetic layers" : "Atlas map update · 2022"}
          </small>
          <p>
            Local classification year, confidence and depth are unavailable.
          </p>
          <button
            type="button"
            className="atlasSave"
            disabled={saved.includes(i)}
            onClick={() => {
              diary.record({
                kind: "map",
                label: `${note.title} · Map cell ${i}`,
                region: "Maldives",
                evidence: note,
              });
              if (!diary.warning) mark([...saved, i]);
            }}
          >
            {saved.includes(i) ? (
              <>
                <Check />
                Saved in journal
              </>
            ) : (
              <>
                <BookOpen />
                Save to journal
              </>
            )}
          </button>
          {diary.warning && <p role="alert">{diary.warning}</p>}
        </div>
      </div>
      <div className="atlasKey">
        {Object.keys(colors)
          .filter((name) => map.examples.has(name))
          .map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={selected === name}
              onClick={() => select(map.examples.get(name) ?? i)}
            >
              <span style={{ background: colors[name] }} />
              {name}
            </button>
          ))}
      </div>
      {!g.synthetic && (
        <details>
          <summary>What can we say about the animals?</summary>
          <p>
            The{" "}
            <a
              href="https://api.obis.org/v3/occurrence?geometry=POLYGON+%28%2873.04+5.07%2C73.24+5.07%2C73.24+5.27%2C73.04+5.27%2C73.04+5.07%29%29&amp;size=2000"
              target="_blank"
              rel="noreferrer"
            >
              OBIS
            </a>{" "}
            regional check on 20 December 2026 covered a wider area. The 12 reef
            manta records had about 31 km of position uncertainty. Five of ten
            day octopus records carried land flags. Neither group supplied
            depths. We cannot place a den or a manta on this map.
          </p>
          <p>
            The swimming animals,{" "}
            <a
              href="https://pubmed.ncbi.nlm.nih.gov/22649542/"
              target="_blank"
              rel="noreferrer"
            >
              octopus camouflage
            </a>{" "}
            and night encounters are animated.
          </p>
        </details>
      )}
      {light && <Sunlight apply={light} />}
      {!g.synthetic && (
        <details>
          <summary>Map sources &amp; limits</summary>
          <p>
            <a
              href="https://allencoralatlas.org/resources/"
              target="_blank"
              rel="noreferrer"
            >
              Allen Coral Atlas
            </a>{" "}
            · 5 m habitat mapping. The{" "}
            <a
              href="https://www.allencoralatlas.org/blog/geomorphic-and-benthic-maps-2022-update/"
              target="_blank"
              rel="noreferrer"
            >
              2022 update
            </a>{" "}
            covers shallow reefs. Habitat mapping generally extends to less than
            10 m depth and reef shape to less than 15 m. These limits give no
            depth for this cell.
          </p>
          <p>
            <a
              href="https://doi.org/10.5281/zenodo.7254221"
              target="_blank"
              rel="noreferrer"
            >
              WorldCover 2021
            </a>{" "}
            · 10 m. Marine classes are hidden wherever this separate layer does
            not confirm water. Pink cells indicate disagreement. Boundaries may
            differ with scale, tides or imagery dates.
          </p>
          <p>
            {atlasCredit}{" "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              Licence
            </a>
          </p>
          <p>
            {note.record}
            <br />
            Release · {g.revision}
          </p>
        </details>
      )}
    </>
  );
}
function Sunlight({ apply }: { apply: Light }) {
  const [date, setDate] = useState(() =>
    new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10),
  );
  const [minutes, setTime] = useState(1080);
  const sun =
    date >= "1900-01-01" && date <= "2100-12-31"
      ? sunAt(date, minutes)
      : undefined;
  return (
    <details>
      <summary>
        <Sun /> Free swim lighting
      </summary>
      <p>
        The accelerated cycle lasts four minutes. Choose a fixed Maldives time
        to preview the sun at the map centre. Water colour and animal behaviour
        stay illustrated.
      </p>
      <label>
        Maldives date
        <input
          type="date"
          min="1900-01-01"
          max="2100-12-31"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <label>
        Time · {sun?.label.split(" ").slice(1).join(" ")}
        <input
          type="range"
          min="0"
          max="1425"
          step="15"
          value={minutes}
          onChange={(e) => setTime(+e.target.value)}
        />
      </label>
      <p>
        {sun
          ? `Estimated solar elevation · ${sun.elevation.toFixed(1)}°`
          : "Choose a valid date"}{" "}
        ·{" "}
        <a
          href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF"
          target="_blank"
          rel="noreferrer"
        >
          NOAA equations
        </a>
      </p>
      <div className="atlasSwitch">
        <button type="button" disabled={!sun} onClick={() => apply(sun)}>
          Swim at this time
        </button>
        <button type="button" onClick={() => apply(undefined)}>
          Accelerated cycle
        </button>
      </div>
    </details>
  );
}
