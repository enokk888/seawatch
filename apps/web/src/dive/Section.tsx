import { useMemo, useState } from "react";
import { safeCsv } from "../../../../packages/science";
import {
  type corridor,
  type section,
  column,
} from "../../../../packages/science/dive";
import type { Water } from "../../../../packages/contracts/dive";
import { credits, statusLabels } from "../../../../packages/contracts";
import { colors } from "../Atlas";
import { km, fmt, position } from "./Profile";
import { Download } from "lucide-react";
type Line = ReturnType<typeof section>;
type Records = ReturnType<typeof corridor>;
export function heat(value: number) {
  const t = Math.max(0, Math.min(1, (value - 13) / 7));
  return `hsl(${210 - t * 179} 70% ${31 + t * 30}%)`;
}
function exportLine(
  line: Line,
  records: Records,
  revision: string,
  width: number,
  synthetic: boolean,
) {
  const csv = [
    [
      "kind",
      "along_m",
      "lon",
      "lat",
      "seabed_m",
      "survey_depth_m",
      "lateral_m",
      "row_id",
      "status",
      "date",
      "width_m",
      "revision",
      "citation",
    ],
    ...line.map((p) => [
      "grid",
      p.metres,
      p.lon,
      p.lat,
      p.bottom,
      null,
      null,
      null,
      null,
      null,
      width,
      revision,
      synthetic ? "Synthetic" : credits.terrain,
    ]),
    ...records.map(({ row: r, metres, offset }) => [
      "survey",
      metres,
      r.lon,
      r.lat,
      null,
      r.depth,
      offset,
      r.id,
      r.status,
      r.date,
      width,
      revision,
      synthetic ? "Synthetic" : credits.survey,
    ]),
  ]
    .map((r) => r.map(safeCsv).join(","))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = "seawatch-transect.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Section({
  line,
  records,
  index,
  setIndex,
  width,
  setWidth,
  water,
  day,
  level,
  setLevel,
  revision,
}: {
  line: Line;
  records: Records;
  index: number;
  setIndex: (n: number) => void;
  width: number;
  setWidth: (n: number) => void;
  water: Water;
  day: number;
  level: number;
  setLevel: (n: number) => void;
  revision: string;
}) {
  const p = line[index],
    length = line[line.length - 1].metres;
  const max = Math.max(
    100,
    Math.ceil(
      Math.max(
        ...line.map((p) => p.bottom ?? 0),
        ...records.map((r) => r.row.depth ?? 0),
      ) / 100,
    ) * 100,
  );
  const x = (m: number) => (m / length) * 900;
  const y = (z: number) => (z / max) * 190;
  const step = 900 / (line.length - 1);
  const model = useMemo(
    () => line.map((p) => column(water, day, p)),
    [line, water, day],
  );
  const valid = water.depths.filter((z) => z <= (p.bottom ?? 0));
  const [shallow, deep] = [Math.min(level, valid.length - 1), valid.length - 1];
  const cells = useMemo(
    () =>
      line.map((p, i) => {
        if (p.bottom == null) return null;
        const bottom = p.bottom;
        const start = x(p.metres) - step / 2;
        return (
          <g key={p.metres}>
            {water.depths.map((z, k) => {
              const v = model[i].values[k];
              if (v === null || z > bottom) return null;
              const lo = k ? (z + water.depths[k - 1]) / 2 : 0;
              const hi = Math.min(bottom, (z + (water.depths[k + 1] ?? z)) / 2);
              return (
                <rect
                  key={z}
                  x={start}
                  y={y(lo)}
                  width={step + 0.4}
                  height={y(hi - lo) + 0.2}
                  fill={heat(v)}
                />
              );
            })}
            <rect
              x={start}
              y={y(bottom)}
              width={step + 0.5}
              height={190 - y(bottom)}
              fill="#294556"
            />
            <path
              d={`M${start} ${y(bottom)}h${step + 0.3}`}
              stroke="#9bb7c8"
              strokeWidth="2"
            />
          </g>
        );
      }),
    [line, water, model, step, max],
  );
  // Combine coincident marks within a display pixel. The list and CSV retain every row.
  const dots = useMemo(() => {
    const seen = new Set<string>();
    return records.map(({ row, metres }) => {
      if (row.depth === null) return null;
      const cx = x(metres),
        cy = y(row.depth);
      const key = [Math.round(cx), Math.round(cy), row.status].join("/");
      if (seen.has(key)) return null;
      seen.add(key);
      return (
        <circle
          key={key}
          cx={cx}
          cy={cy}
          r="3.5"
          fill={colors[row.status]}
          stroke="#081823"
          strokeWidth=".8"
        />
      );
    });
  }, [records, max, length]);
  const [open, expand] = useState(false);
  return (
    <div className="dslice">
      <div className="drow">
        <h2>Seafloor section</h2>
        <label>
          Corridor{" "}
          <select
            aria-label="Corridor width"
            value={width}
            onChange={(e) => setWidth(+e.target.value)}
          >
            {[500, 1000, 2000, 5000].map((n) => (
              <option key={n} value={n}>
                {n / 1000} km
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() =>
            exportLine(line, records, revision, width, water.synthetic)
          }
        >
          <Download /> CSV
        </button>
      </div>
      <div className="dkey">
        {Object.entries(colors).map(([k, v]) => (
          <span style={{ color: v }} key={k}>
            ● {statusLabels[k as keyof typeof colors]}
          </span>
        ))}
        <span>{records.length} rows</span>
      </div>
      <div className="dplot">
        {[0, 0.5, 1].map((t) => (
          <small key={t} style={{ top: `${t * 100}%` }}>
            {max * t} m
          </small>
        ))}
        <svg
          viewBox="0 0 900 190"
          preserveAspectRatio="none"
          role="img"
          aria-label="Seabed, daily model cells and survey depths"
        >
          <title>Distance from A versus depth in metres</title>
          {cells}
          {dots}
          <path
            d={`M${x(p.metres)} 0V190`}
            stroke="white"
            strokeDasharray="4 3"
            strokeWidth="2"
          />
          {deep >= 0 && (
            <circle
              cx={x(p.metres)}
              cy={y(water.depths[shallow])}
              r="5"
              fill="white"
              stroke="#051e2d"
              strokeWidth="2"
            />
          )}
        </svg>
        <button
          aria-label="Pick distance in section"
          type="button"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setIndex(
              e.detail
                ? Math.round(
                    ((e.clientX - r.left) / r.width) * (line.length - 1),
                  )
                : Math.floor(line.length / 2),
            );
          }}
        />
        <input
          aria-label="Distance from A"
          type="range"
          min="0"
          max={line.length - 1}
          value={index}
          aria-valuetext={km(p.metres)}
          onChange={(e) => setIndex(+e.target.value)}
        />
      </div>
      <div className="drow">
        <b>A · {km(p.metres)}</b>
        <strong>
          {p.bottom === null ? "Land or gap" : `${fmt(p.bottom, 0)} m bottom`}
        </strong>
        <span>B · {km(length)}</span>
      </div>
      <div className="drow">
        <small>{position(p)}</small>
        <small>{fmt(line[1].metres, 1)} m spacing</small>
      </div>
      <div className="dnote">
        <div className="drow">
          <h2>Descend at cursor</h2>
          <em>
            {deep >= 0
              ? `${fmt(water.depths[shallow], 1)} m · ${fmt(model[index].values[shallow], 3)} °C`
              : "No sampled water level"}
          </em>
        </div>
        {deep >= 0 && (
          <input
            type="range"
            aria-label="Descent level"
            min="0"
            max={deep}
            value={shallow}
            aria-valuetext={`${fmt(valid[shallow], 1)} m`}
            onChange={(e) => setLevel(+e.target.value)}
          />
        )}
        <small>
          Copernicus daily potential temperature · {km(model[index].offset)} to
          cell · stops at last sampled level above bottom
        </small>
      </div>
      <details onToggle={(e) => expand(e.currentTarget.open)}>
        <summary>
          Survey evidence · {records.length} rows ·{" "}
          {records.filter((r) => r.row.depth === null).length} missing depths
        </summary>
        <p>
          Showing up to 30 nearest rows per group. CSV includes all rows. Rows
          project laterally onto the line at recorded depths. Local relief can
          differ. Empty areas indicate no matching rows in this survey.
        </p>
        {open &&
          [true, false].map((missing) => (
            <div key={String(missing)}>
              <h2>{missing ? "Unrecorded depths" : "Recorded depths"}</h2>
              {records
                .filter((r) => (r.row.depth === null) === missing)
                .sort(
                  (a, b) =>
                    Math.abs(a.metres - p.metres) -
                    Math.abs(b.metres - p.metres),
                )
                .slice(0, 30)
                .map(({ row: r, metres, offset }) => (
                  <p key={r.id}>
                    #{r.id} · {r.date} · {statusLabels[r.status]} ·{" "}
                    {r.depth === null ? "Unknown depth" : `${r.depth} m`} ·{" "}
                    {km(metres)} from A · {fmt(offset, 1)} m lateral
                  </p>
                ))}
            </div>
          ))}
      </details>
    </div>
  );
}
