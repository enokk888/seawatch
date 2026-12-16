import { useEffect } from "react";
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  X,
  History,
} from "lucide-react";
import type { historySeries } from "../../../../packages/science/history";
import "./time.css";
const fmt = (n: number) => n.toLocaleString("en-US");
type Props = {
  browse: () => void;
  series: ReturnType<typeof historySeries>;
  year: number;
  playing: boolean;
  play: (v: boolean) => void;
  seek: (year: number | null) => void;
};
export function TimeMachine({
  browse,
  series: { bins, undated },
  year,
  playing,
  play,
  seek,
}: Props) {
  const b = bins[year - bins[0].year];
  const sampled = bins.filter((x) => x.records);
  const prev = sampled.filter((x) => x.year < year).at(-1);
  const next = sampled.find((x) => x.year > year);
  const start = bins[0].year,
    end = bins[bins.length - 1].year;
  const maxRecords = Math.max(...bins.map((x) => x.records));
  const maxVisits = Math.max(...bins.map((x) => x.visits));
  function move(to: number | null) {
    play(false);
    seek(to);
  }
  useEffect(() => {
    if (!playing) return;
    if (!next) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(next.year), 1100);
    function hide() {
      if (document.hidden) play(false);
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [playing, next, seek, play]);
  return (
    <section className="timeMachine" aria-label="Time machine">
      <div className="timeHeading">
        <h2>
          <History />
          Time machine
        </h2>
        <span>Observation year</span>
        <button
          type="button"
          aria-label="Close time machine"
          onClick={() => move(null)}
        >
          <X />
        </button>
      </div>
      <div
        className="timeStats"
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        <strong>{year}</strong>
        <div>
          <b>{fmt(b.totalRecords)}</b>
          {b.totalRecords === 1 ? " record" : " records"}
          <small>+{fmt(b.records)} this year</small>
        </div>
        <div>
          <b>{fmt(b.totalVisits)}</b>
          {b.totalVisits === 1 ? " visit" : " visits"}
          <small>+{fmt(b.visits)} this year</small>
        </div>
      </div>
      <div className="timeControls">
        <div className="timeButtons">
          <button
            type="button"
            disabled={!prev}
            aria-label="Previous sampled year"
            onClick={() => prev && move(prev.year)}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            className="timePlay"
            aria-label={
              playing
                ? "Pause timeline"
                : next
                  ? "Play timeline"
                  : "Replay timeline"
            }
            disabled={sampled.length < 2}
            onClick={() => {
              if (!playing && !next) seek(sampled[0].year);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
          <button
            type="button"
            disabled={!next}
            aria-label="Next sampled year"
            onClick={() => next && move(next.year)}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="timePlot">
          <div
            className="timeBars"
            aria-hidden="true"
            style={{
              marginInline: bins.length > 1 ? `-${50 / (bins.length - 1)}%` : 0,
            }}
          >
            {bins.map((x) => (
              <div key={x.year} className={x.year > year ? "future" : ""}>
                <i
                  style={{
                    height: x.records
                      ? `${Math.max(5, (100 * x.records) / maxRecords)}%`
                      : 0,
                  }}
                />
                <i
                  style={{
                    height: x.visits
                      ? `${Math.max(5, (100 * x.visits) / maxVisits)}%`
                      : 0,
                  }}
                />
              </div>
            ))}
          </div>
          <input
            type="range"
            min={start}
            max={end}
            value={year}
            aria-label="Observation year"
            aria-valuetext={
              year +
              ", " +
              b.records +
              " records and " +
              b.visits +
              " visits this year"
            }
            onChange={(e) => move(Number(e.target.value))}
          />
          <div className="timeTicks">
            <span>{start}</span>
            <span>{end}</span>
          </div>
        </div>
      </div>
      <p>
        {!sampled.length
          ? "No dated matches. "
          : !b.records
            ? "No records this year. "
            : ""}
        {fmt(undated)} undated excluded · {fmt(b.unlinked)} without a reliable
        event ID through {year}. Visits estimate sampling effort. Counts cannot
        establish population trends.
      </p>
      <div className="yearLinks">
        <button type="button" disabled={!b.records} onClick={browse}>
          Browse {year} <ChevronRight />
        </button>
      </div>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) play(false);
        }}
      >
        <summary>Timeline methods</summary>
        <p>
          Map points accumulate through the observation year. Gold rings mark
          groups with records that year. Playback skips empty years. Drag or use
          arrow keys to inspect every year.
        </p>
        <p>
          Upper bars show annual records, lower bars show annual visits. Each
          uses its own scale with a minimum visible mark. Peaks are{" "}
          {fmt(maxRecords)} records and {fmt(maxVisits)} visits.
        </p>
        <p>
          Visits approximate sampling effort using distinct event IDs within
          each dataset. This year {fmt(b.missing)} records lack usable IDs and{" "}
          {fmt(b.ambiguous)} have IDs spanning multiple years. These contribute
          only to record counts. Sampling duration and area are unknown.
        </p>
        <p>
          Publication dates are unavailable per record. Dataset citations in
          Sources may be newer than the observations. The underlying map layers
          stay fixed.
        </p>
      </details>
    </section>
  );
}
