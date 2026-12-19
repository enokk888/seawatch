import { useState, useMemo, useRef } from "react";
import {
  Waves,
  Globe2,
  Fish,
  Map as MapIcon,
  ArrowDownToLine,
  Route,
  Focus,
} from "lucide-react";
import { type load, credits } from "../../../../packages/contracts";
import { readWater } from "../../../../packages/contracts/dive";
import { type Point, lookup } from "../../../../packages/science";
import { section, corridor, distance } from "../../../../packages/science/dive";
import { relief } from "../terrain";
import { Profile, fmt } from "./Profile";
import { Section, heat } from "./Section";
import "./dive.css";
import { Descent } from "./Descent";

type Pack = Awaited<ReturnType<typeof load>>;
export async function dive(pack: Pack) {
  const w = await readWater(pack.synthetic);
  return <Dive pack={pack} w={w} />;
}
const X = (p: Point) => (p.lon - 3) * 820,
  Y = (p: Point) => (42.8 - p.lat) * 1110;
const initial = [
  { lon: 3.34, lat: 42.587 },
  { lon: 3.56, lat: 42.453 },
];
function Dive({
  pack,
  w,
}: {
  pack: Pack;
  w: Awaited<ReturnType<typeof readWater>>;
}) {
  const [ends, update] = useState(initial);
  const [start, mark] = useState<Point | null>(null);
  const [drawing, draw] = useState(false);
  const [full, zoom] = useState(false);
  const [show, toggle] = useState(false);
  const [width, setWidth] = useState(2000);
  const [index, setIndex] = useState<number | null>(null);
  const [cast, choose] = useState(0),
    [day, date] = useState(0),
    [level, setLevel] = useState(0);
  const [error, warn] = useState("");
  const map = useRef<SVGSVGElement>(null);
  const terrain = useMemo(() => relief(pack, false).toDataURL(), [pack]);
  const line = useMemo(
    () =>
      section(ends[0], ends[1], (p) => {
        const cell = lookup(pack, p);
        return cell && cell.elevation < 0 && cell.tid !== 0
          ? -cell.elevation
          : null;
      }),
    [pack, ends],
  );
  const at = index ?? Math.floor(line.length / 2);
  const records = useMemo(
    () => corridor(line, pack.rows, width),
    [line, pack, width],
  );
  const c = w.casts[cast];
  function change(a: Point, b: Point) {
    if (distance(a, b) < 1) {
      warn("Choose points at least one metre apart.");
      return;
    }
    warn("");
    update([a, b]);
    setIndex(null);
    zoom(false);
    mark(null);
    draw(false);
  }
  function pick(i: number) {
    choose(i);
    const d = w.days.findIndex(
      (day) => day.day === w.casts[i].time.slice(0, 10),
    );
    if (d >= 0) date(d);
  }
  const xs = ends.map(X),
    ys = ends.map(Y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const boxWidth = Math.max(...xs) - left + 54,
    boxHeight = Math.max(...ys) - top + 54;
  const scale = full ? 1.65 : Math.max(boxHeight, boxWidth * 0.65) / 280;
  const bounds = [left - 27, top - 27, boxWidth, boxHeight].join(" ");
  const path = line.map((p) => `${X(p)},${Y(p)}`).join(" ");
  return (
    <div className="dive">
      <header>
        <div className="brand">
          <Waves />
          SeaWatch
        </div>
        <nav>
          <a href="?view=atlas">
            <MapIcon /> Canyon
          </a>
          <a href="?explore=world">
            <Globe2 /> World
          </a>
          <a href="?explore=lion">
            <Fish /> Life
          </a>
          <a href="?view=dive" className="current">
            <ArrowDownToLine /> Dive
          </a>
        </nav>
        {w.synthetic && <b>Synthetic demo</b>}
      </header>
      <div className="dgrid">
        <div className="dside">
          {pack.latest !== pack.revision && (
            <p role="status">
              Pinned canyon snapshot ·{" "}
              {pack.latest ? "differs from latest" : "latest unavailable"}
            </p>
          )}
          <b className="dcap">Gulf of Lion / 01</b>
          <h1>Water column</h1>
          {c ? (
            <>
              <label>
                Argo float · cycle
                <select
                  value={cast}
                  aria-label="Argo cast"
                  onChange={(e) => pick(+e.target.value)}
                >
                  {w.casts.map((f, i) => (
                    <option key={f.key} value={i}>
                      {f.key.replace("_", " · ")} / {f.time.slice(0, 10)}
                    </option>
                  ))}
                </select>
              </label>
              <Profile
                key={c.key}
                water={w}
                cast={c}
                point={line[at]}
                day={day}
                level={level}
              />
            </>
          ) : (
            <p>No Argo profiles in this release.</p>
          )}
          <details>
            <summary>Sources &amp; methods</summary>
            {w.synthetic ? (
              <p>Synthetic test data</p>
            ) : (
              <>
                <p>
                  <a href="https://doi.org/10.17882/42182">Argo</a> ·
                  International Argo Program and contributing national programs.{" "}
                  {c && (
                    <a href={w.sources[`D${c.key}.nc`].url}>Original profile</a>
                  )}
                </p>
                <p>
                  Generated using E.U.{" "}
                  <a href="https://doi.org/10.48670/mds-00375">
                    Copernicus Marine Service Information
                  </a>
                  . Mediterranean physics reanalysis, 4.2 km, daily potential
                  temperature. Native cell nearest each location. Black gaps
                  indicate missing or masked bins. Coloured bands extend halfway
                  to adjacent selected levels.
                </p>
                <p>{credits.terrain}</p>
                <p>{credits.survey}</p>
              </>
            )}
            <a href={`/dive/${w.id}.json`}>Water data &amp; source hashes</a> ·{" "}
            <a href={`/?release=${pack.revision}`}>Canyon snapshot</a>
          </details>
        </div>
        <div className="dmain">
          <div className="drow dtitle">
            <h2>Lacaze-Duthiers Canyon</h2>
            <Descent
              pack={pack}
              p={line[at]}
              records={records}
              water={w}
              day={day}
              width={width}
              level={level}
              setLevel={setLevel}
            />
            <button
              type="button"
              aria-pressed={drawing}
              onClick={() => {
                mark(null);
                draw(!drawing);
                zoom(true);
                warn("");
              }}
            >
              <Route />
              {drawing ? "Cancel" : "Draw line"}
            </button>
            <button
              type="button"
              aria-label="Switch map extent"
              onClick={() => zoom(!full)}
            >
              <Focus />
            </button>
          </div>
          <div className="dmap">
            <svg
              ref={map}
              viewBox={full ? "-20 -20 860 706" : bounds}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="Canyon transect from A to B"
            >
              <title>
                Argo positions in gold with selected profile circled. White
                point tracks section cursor.
              </title>
              <image
                href={terrain}
                width="820"
                height="666"
                preserveAspectRatio="none"
              />
              {show &&
                w.days[day].slices[level].map((v, i) => {
                  const dx = (w.x[1] - w.x[0]) * 820,
                    dy = (w.y[1] - w.y[0]) * 1110;
                  const p = {
                    lon: w.x[i % w.x.length],
                    lat: w.y[Math.floor(i / w.x.length)],
                  };
                  return (
                    v !== null && (
                      <rect
                        key={String(i) + v}
                        x={X(p) - dx / 2}
                        y={Y(p) - dy / 2}
                        width={dx}
                        height={dy}
                        fill={heat(v)}
                        opacity=".75"
                      />
                    )
                  );
                })}
              <polyline
                points={path}
                fill="none"
                stroke="#70ffdc"
                strokeOpacity=".25"
                strokeLinecap="round"
                strokeWidth={width / 100}
              />
              <polyline
                points={path}
                fill="none"
                stroke="#85ffe8"
                strokeWidth={1.6 * scale}
              />
              {w.casts.map((f, i) => (
                <g
                  key={f.key}
                  transform={`translate(${X(f)} ${Y(f)}) scale(${scale})`}
                >
                  {cast === i && (
                    <circle
                      r="12"
                      fill="none"
                      stroke="#ffbf72"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    r="6"
                    fill="#ffbf72"
                    stroke="#19212d"
                    strokeWidth="2"
                  />
                </g>
              ))}
              <circle
                cx={X(line[at])}
                cy={Y(line[at])}
                r={5 * scale}
                fill="white"
                stroke="#052135"
              />
              {(start ? [start] : ends).map((p, i) => (
                <g
                  key={i ? "B" : "A"}
                  transform={`translate(${X(p)} ${Y(p)}) scale(${scale})`}
                >
                  <circle r="13" fill="#9affea" />
                  <text
                    y="5"
                    textAnchor="middle"
                    fill="#082432"
                    fontSize="14"
                    fontWeight="800"
                  >
                    {i ? "B" : "A"}
                  </text>
                </g>
              ))}
            </svg>
            {drawing && (
              <button
                type="button"
                className="draw"
                aria-label="Place endpoint"
                onClick={(e) => {
                  const matrix = map.current?.getScreenCTM();
                  if (!matrix) return;
                  const { x, y } = new DOMPoint(
                    e.clientX,
                    e.clientY,
                  ).matrixTransform(matrix.inverse());
                  const p = { lon: 3 + x / 820, lat: 42.8 - y / 1110 };
                  if (x < 0 || x >= 820 || y <= 0 || y > 666) {
                    warn("Pick a point inside the map.");
                    return;
                  }
                  warn("");
                  if (start) change(start, p);
                  else mark(p);
                }}
              />
            )}
            <span>
              {drawing
                ? `Place ${start ? "B" : "A"} on map`
                : "● Argo casts  /  GEBCO 2026"}
            </span>
          </div>
          {error && <p role="alert">{error}</p>}
          <details>
            <summary>Endpoint coordinates</summary>
            <form
              key={JSON.stringify(ends)}
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const point = (i: number) => ({
                  lon: Number(f.get(`lon${i}`)),
                  lat: Number(f.get(`lat${i}`)),
                });
                change(point(0), point(1));
              }}
            >
              {ends.map((p, i) => (
                <label key={i ? "B" : "A"}>
                  {i ? "B" : "A"} · Longitude / latitude
                  <input
                    aria-label={`${i ? "B" : "A"} longitude`}
                    type="number"
                    step="any"
                    min={3}
                    max={3.999999}
                    required
                    name={`lon${i}`}
                    defaultValue={fmt(p.lon, 6)}
                  />
                  <input
                    aria-label={`${i ? "B" : "A"} latitude`}
                    type="number"
                    step="any"
                    min={42.2}
                    max={42.799999}
                    required
                    name={`lat${i}`}
                    defaultValue={fmt(p.lat, 6)}
                  />
                </label>
              ))}
              <button type="submit">Apply line</button>
            </form>
          </details>
          <div className="drow dmodel">
            <button
              type="button"
              aria-pressed={show}
              onClick={() => toggle(!show)}
            >
              Model overlay
            </button>
            <select
              aria-label="Model day"
              value={day}
              onChange={(e) => date(+e.target.value)}
            >
              {w.days.map((d, i) => (
                <option key={d.day} value={i}>
                  {d.day}
                </option>
              ))}
            </select>
            <select
              aria-label="Model depth"
              value={level}
              onChange={(e) => setLevel(+e.target.value)}
            >
              {w.depths.map((z, i) => (
                <option key={z} value={i}>
                  {fmt(z, 1)} m
                </option>
              ))}
            </select>
            <small>
              θ°C · ≤13 <i /> ≥20 °C
            </small>
          </div>
          <Section
            {...{
              line,
              records,
              index: at,
              setIndex,
              width,
              setWidth,
              water: w,
              day,
              level,
              setLevel,
              revision: pack.revision,
            }}
          />
        </div>
      </div>
    </div>
  );
}
