import { useMemo } from "react";
import { depthBands, matchesDepth, type Band } from "../../../packages/science";
import type { Row } from "../../../packages/contracts";

const ticks = ["<300", "300–399", "400–499", "500+"];
export function Depth({
  rows,
  band,
  choose,
}: {
  rows: Row[];
  band: Band;
  choose: (v: Band) => void;
}) {
  const counts = useMemo(
    () =>
      depthBands.map(
        (b) => rows.filter((r) => matchesDepth(r.depth, b)).length,
      ),
    [rows],
  );
  const unknown = counts[6],
    max = Math.max(1, ...counts.slice(2, 6));
  return (
    <div className="depth">
      <label>
        Observation depth
        <select
          value={band.id}
          onChange={(e) =>
            choose(
              depthBands.find((b) => b.id === e.target.value) ?? depthBands[0],
            )
          }
        >
          {depthBands.map((b, i) => (
            <option key={b.id} value={b.id}>
              {b.name} · {counts[i].toLocaleString("en-US")}
            </option>
          ))}
        </select>
      </label>
      <div className="bands">
        {depthBands.slice(2, 6).map((b, i) => (
          <button
            type="button"
            aria-pressed={band.id === b.id}
            key={b.id}
            onClick={() => choose(band.id === b.id ? depthBands[0] : b)}
            aria-label={`${ticks[i]} · ${b.name} · ${counts[i + 2]} records`}
          >
            <span style={{ height: Math.round((30 * counts[i + 2]) / max) }} />
            {ticks[i]}
          </button>
        ))}
      </div>
      {band.id !== "all" && band.id !== "unknown" && unknown > 0 && (
        <p role="status" className="warning">
          {unknown.toLocaleString("en-US")} excluded without depth. Reported
          absences lack depth, so detection rates cannot be inferred.
        </p>
      )}
    </div>
  );
}
