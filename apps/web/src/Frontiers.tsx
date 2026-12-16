import {
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  ArrowUpRight,
} from "lucide-react";
import { useMemo } from "react";
import type { Pack, Row } from "../../../packages/contracts";
import type { Entry } from "../../../packages/contracts/notebook";
import { cell, type Bins } from "../../../packages/science";
import {
  metrics,
  rankCells,
  type Metric,
} from "../../../packages/science/frontier";
import { Launch } from "./notebook/Launch";
import { useCoverage } from "./useCoverage";

export function useFrontiers(
  pack: Pack,
  rows: Row[],
  bins: Bins | null | undefined,
  grid: number,
  metric: Metric | null,
  picked: string[] | undefined,
  key: string | null,
) {
  const other = grid === 500 ? 1000 : 500;
  const second = useCoverage(rows, other, !!metric);
  const result = useMemo(
    () => (metric ? rankCells(pack, bins, grid, metric, picked) : undefined),
    [pack, bins, grid, metric, picked],
  );
  const items = result?.items ?? [];
  const index = Math.max(
    0,
    items.findIndex((v) => v.key === key),
  );
  const item = items[index];
  const anchor = useMemo(
    () => item && rows.find((r) => r.id === item.anchor),
    [item, rows],
  );
  const alternate = useMemo(
    () =>
      anchor && metric
        ? rankCells(pack, second, other, metric, [cell(anchor, other)])
        : undefined,
    [pack, second, other, anchor, metric],
  );
  return { result, index, item, anchor, alternate, other };
}

const dives = (n: number) => (n === 1 ? "1 dive" : `${n} dives`);
export function Frontiers({
  data,
  grid,
  metric,
  picked,
  setMetric,
  setScope,
  focus,
  inspect,
  snapshot,
}: {
  data: ReturnType<typeof useFrontiers>;
  grid: number;
  metric: Metric;
  picked: boolean;
  setMetric: (m: Metric) => void;
  setScope: (v: boolean) => void;
  focus: (key: string) => void;
  inspect: (row: Row) => void;
  snapshot: () => Entry;
}) {
  const { result, index, item, anchor, alternate, other } = data;
  const alt = alternate?.items[0];
  const question =
    item &&
    (metric === "oldest"
      ? `Has this cell been surveyed again since ${item.latest}?`
      : metric === "visits"
        ? "Could other survey logs document additional dives here?"
        : "Does limited sampling explain the low record count here?");
  const sensitivity = alt
    ? `${dives(alt.events)} · ${alt.accepted} accepted · ${alt.latest}`
    : alternate === null
      ? "Unavailable"
      : alternate
        ? "Outside coverage"
        : "Computing…";
  return (
    <div className="frontier">
      <select
        aria-label="Rank cells by"
        value={metric}
        onChange={(e) => setMetric(e.target.value as Metric)}
      >
        {Object.entries(metrics).map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
      <select
        aria-label="Ranking area"
        value={picked ? "picked" : "all"}
        onChange={(e) => setScope(e.target.value === "picked")}
      >
        <option value="all">Canyon · all matching cells</option>
        <option value="picked">Map selection · A and B only</option>
      </select>
      <p>
        SEANOE · Uses the survey filters below across the study area,
        independent of zoom.
        {picked && " Pick up to two cells on the map or use arrows and Enter."}
      </p>
      {!result ? (
        <p role="status">
          {result === null
            ? "Coverage unavailable. No rankings."
            : "Computing coverage…"}
        </p>
      ) : (
        <>
          <div role="status">
            {result.items.length} eligible · {result.excluded.review} review
            only · {result.excluded.masked} masked
            {picked && ` · ${result.excluded.empty} empty`}
          </div>
          {item && anchor ? (
            <article>
              <div className="spread">
                <b>
                  Rank {item.rank} of {result.items.length}
                </b>
                <button
                  type="button"
                  className="link"
                  onClick={() => focus(item.key)}
                >
                  <LocateFixed /> Locate
                </button>
              </div>
              <div className="spread candidates">
                <button
                  type="button"
                  aria-label="Previous candidate"
                  disabled={!index}
                  onClick={() => focus(result.items[index - 1].key)}
                >
                  <ChevronLeft />
                </button>
                <select
                  aria-label="Ranked cell"
                  value={item.key}
                  onChange={(e) => focus(e.target.value)}
                >
                  {result.items.map((v) => (
                    <option key={v.key} value={v.key}>
                      #{v.rank} · {v.key}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Next candidate"
                  disabled={index === result.items.length - 1}
                  onClick={() => focus(result.items[index + 1].key)}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="frontNumbers">
                <span>
                  <strong>{item.events}</strong>Dives
                </span>
                <span>
                  <strong>{item.accepted}</strong>Accepted
                </span>
                <span>
                  <strong>{item.latest}</strong>Last visit
                </span>
              </div>
              <button
                type="button"
                className="link"
                onClick={() => inspect(anchor)}
              >
                Latest record #{anchor.id} · {anchor.dive}
                <ArrowUpRight />
              </button>
              <small>
                At {other} m around record #{anchor.id}
              </small>
              <p>{sensitivity}</p>
              <strong>{question}</strong>
              <Launch
                label="Save as question"
                capture={() => ({
                  ...snapshot(),
                  label: `Frontier · ${item.key} · ${grid} m`,
                  annotation: `${question}\n${metrics[metric]} · rank ${item.rank} of ${result.items.length} · ${dives(item.events)} · ${item.accepted} accepted · latest ${item.latest} (#${anchor.id}).`,
                })}
              />
            </article>
          ) : (
            <p>
              {picked
                ? "Select A or B with accepted evidence."
                : "No eligible cells under these filters."}
            </p>
          )}
        </>
      )}
      <details>
        <summary>How ranking works</summary>
        <p>
          Each cruise and dive pair counts once per cell. Detections and
          non-detections both count. Records group repeated source rows. Oldest
          uses the last matching visit in the release.
        </p>
        <p>
          Equal scores share a rank, ordered by cell ID (1, 1, 3). The lowest
          record ID on the latest date anchors the second grid. Its footprint
          may include different observations.
        </p>
        <p>
          Empty cells, review records and cells outside the ocean mask are
          excluded. Canyon totals start with cells containing matches. Sparse
          evidence alone cannot establish absence or survey effort.
        </p>
      </details>
    </div>
  );
}
