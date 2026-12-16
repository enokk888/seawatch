import { useState } from "react";
import type { Water } from "../../../../packages/contracts/dive";
import { column, distance } from "../../../../packages/science/dive";
import type { Point } from "../../../../packages/science";

export const fmt = (v: number | null, n = 2) =>
  v == null ? "Gap" : v.toFixed(n);
export const km = (m: number) => `${fmt(m / 1000, 2)} km`;
export const position = (p: Point) =>
  `${fmt(p.lat, 4)}° N · ${fmt(p.lon, 4)}° E`;
export function Profile({
  water: w,
  cast: c,
  day,
  point,
  level,
}: {
  water: Water;
  cast: Water["casts"][number];
  day: number;
  point: Point;
  level: number;
}) {
  const [field, setField] = useState(4);
  const [index, select] = useState(0);
  const model = column(w, day, c);
  const row = c.levels[index];
  const theta = field === 4;
  const units = field === 3 ? "" : " °C";
  const bottom =
    Math.ceil(Math.max(...c.levels.map((r) => r[0] ?? 0)) / 100) * 100;
  const samples = c.levels.map((r) => ({ z: r[0], value: r[field] }));
  const predictions = w.depths
    .map((z, i) => ({ z, value: model.values[i] }))
    .filter((p) => p.z <= bottom);
  const values = [...samples, ...(theta ? predictions : [])].flatMap((p) =>
    p.value === null ? [] : [p.value],
  );
  const min = values.length ? Math.floor(Math.min(...values) * 10) / 10 : 0;
  const max = values.length
    ? Math.max(min + 0.1, Math.ceil(Math.max(...values) * 10) / 10)
    : 1;
  const x = (v: number) => 44 + (250 * (v - min)) / (max - min);
  const y = (z: number) => 32 + (z / bottom) * 250;
  function trace(series: typeof samples, color: string, dash?: string) {
    let prev = false;
    const path = series
      .map(({ value, z }) => {
        if (value === null || z === null) {
          prev = false;
          return "";
        }
        const cmd = prev ? "L" : "M";
        prev = true;
        return `${cmd + x(value)} ${y(z)}`;
      })
      .join(" ");
    return (
      <g fill={color}>
        <path
          d={path}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={dash}
        />
        {series.map(
          ({ value, z }, i) =>
            value !== null &&
            z !== null && (
              <circle
                key={String(i) + z}
                cx={x(value)}
                cy={y(z)}
                r={dash ? 3 : 1.75}
              />
            ),
        )}
      </g>
    );
  }
  const hours = (Date.parse(c.time) - Date.parse(w.days[day].day)) / 3600000;
  return (
    <>
      <p>
        {position(c)}
        <br />
        {km(distance(c, point))} from cursor · {c.time.slice(11, 19)} UTC
      </p>
      <select
        aria-label="Profile variable"
        value={field}
        onChange={(e) => setField(+e.target.value)}
      >
        <option value="4">Potential temperature (°C)</option>
        <option value="2">In situ temperature (°C)</option>
        <option value="3">Practical salinity</option>
      </select>
      <div className="dkey">
        <b>● Argo · QC 1</b>
        {theta && <em>┄ Copernicus daily mean</em>}
      </div>
      <svg
        className="profile"
        viewBox="0 0 320 297"
        role="img"
        aria-label="Depth in metres increasing downward"
      >
        <title>
          Argo depth profile. Inspect each level with the slider below.
        </title>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <path
              stroke="#284351"
              d={`M44 ${y(bottom * t)}h250 M${44 + 250 * t} 32v250`}
            />
            <text x="35" y={y(bottom * t) + 4} textAnchor="end">
              {t ? bottom * t : "m"}
            </text>
            <text x={44 + 250 * t} y="19" textAnchor="middle">
              {fmt(min + (max - min) * t, 2)}
            </text>
          </g>
        ))}
        {theta && trace(predictions, "#ffbe77", "5 4")}
        {trace(samples, "#65e6d3")}
        {row[0] != null && (
          <path d={`M44 ${y(row[0])}h250`} stroke="white" opacity=".65" />
        )}
        {row[0] != null && row[field] != null && (
          <circle
            cx={x(row[field])}
            cy={y(row[0])}
            r={5}
            fill="#65e6d3"
            stroke="white"
          />
        )}
      </svg>
      <div className="drow">
        <strong>{fmt(row[0], 1)} m</strong>
        <b>
          {fmt(row[field], 3)}
          {units}
        </b>
      </div>
      <input
        type="range"
        aria-label="Argo level"
        aria-valuetext={`${fmt(row[0], 1)} m, ${fmt(row[field], 3)}${units}`}
        min={0}
        max={samples.length - 1}
        value={index}
        onChange={(e) => select(+e.target.value)}
      />
      <small>
        Level {index + 1} / {samples.length} · {fmt(row[1], 1)} dbar · TEOS-10
        depth
      </small>
      {theta && (
        <div className="dnote">
          <em>Model at float · {fmt(model.values[level], 3)} °C</em>
          <p>
            {fmt(w.depths[level], 1)} m · {km(model.offset)} to cell centre
            <br />
            Cast {fmt(Math.abs(hours), 2)} h {hours >= 0 ? "after" : "before"}{" "}
            model day start (UTC)
          </p>
        </div>
      )}
      <p>
        Delayed-mode adjusted values. Gaps mark missing or rejected samples.
        Oxygen unavailable.
      </p>
    </>
  );
}
