import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Microscope,
  X,
} from "lucide-react";
import { openVents, type VentPack } from "../../../../packages/contracts/vents";
import {
  category,
  degrees,
  depthRange,
  sampleNote,
  zones,
} from "../../../../packages/science/vents";
import type { Diary } from "./diary";
import "./vents.css";

export function VentLab({
  dialog,
  diary,
  requested,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  diary: Diary;
  requested: boolean;
}) {
  const [pack, load] = useState<VentPack>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    fail(false);
    openVents(diary.synthetic, controller.signal)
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
      className="ventLab"
      ref={dialog}
      aria-label="Vent samples"
      onPointerUp={(e) => {
        if (e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="ventBody">
        <div className="ventTop">
          <span>
            <Microscope />{" "}
            {diary.synthetic
              ? "Synthetic exercise"
              : "East Pacific Rise · WHOI"}
          </span>
          <button
            aria-label="Close samples"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        {pack ? (
          <Study data={pack} diary={diary} />
        ) : failed ? (
          <div role="alert">
            The vent archive could not be verified. The illustrated dive is
            still available.
            <button type="button" onClick={() => retry(attempt + 1)}>
              Retry archive
            </button>
          </div>
        ) : (
          <p role="status">Opening the sample archive…</p>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

function Study({ data, diary }: { data: VentPack; diary: Diary }) {
  const { events, synthetic, totals } = data;
  const [index, setIndex] = useState(() =>
    events.findIndex((e) => e.id === (synthetic ? "practice-1" : "22-H-96-10")),
  );
  const [code, choose] = useState(synthetic ? "tubes" : "Riftia_pachyptila");
  const [saved, mark] = useState<string[]>([]);
  const top = useRef<HTMLSelectElement>(null);
  const e = events[index];
  const readings = events.map((event) =>
    event.rows.find((row) => row.code === code),
  );
  const r = readings[index];
  if (!e || !r || readings.some((v) => !v))
    return <p role="alert">This archive has an incomplete series.</p>;
  const found = readings.filter((v) => v?.count).length;
  const evidence = sampleNote(data, e, r);
  const logged = saved.includes(r.id);
  const options = [...e.rows].sort((a, b) =>
    category(e, a).localeCompare(category(e, b)),
  );
  function select(i: number) {
    setIndex(i);
    const dialog = top.current?.closest("dialog");
    if (
      dialog &&
      top.current &&
      top.current.getBoundingClientRect().top <
        dialog.getBoundingClientRect().top + 55
    )
      dialog.scrollTo(0, 0);
  }
  function jump(match: (i: number) => boolean) {
    for (let distance = 1; distance <= events.length; distance++) {
      const i = (index + distance) % events.length;
      if (match(i)) {
        select(i);
        return;
      }
    }
  }
  return (
    <>
      <div className="ventIntro">
        <h2>Life on a sampler</h2>
        <p>
          Scientists placed surfaces near the vents. Back in the lab, they
          counted the animals under a microscope. The dive is illustrated.
        </p>
      </div>
      <label className="ventSelect">
        {r.name === "Riftia pachyptila"
          ? "Giant tubeworm · change organism"
          : "Organism or group"}
        <select
          ref={top}
          value={code}
          onChange={(ev) => choose(ev.target.value)}
        >
          {options.map((row) => (
            <option key={row.code} value={row.code}>
              {category(e, row)}
            </option>
          ))}
        </select>
      </label>
      <div className="ventResult" aria-live="polite" aria-atomic="true">
        <div>
          <b>{r.count.toLocaleString("en-US")}</b>
          <span>
            {r.count === 0
              ? "None recorded on this sampler"
              : r.count === 1
                ? "Preserved specimen"
                : "Preserved specimens"}
          </span>
        </div>
        <div>
          <strong>{e.site}</strong>
          <span>{depthRange(e)}</span>
        </div>
      </div>
      <div className="ventJourney">
        <div>
          <small>Deployed</small>
          <strong>{e.deployed}</strong>
          <span>{zones[e.zone]} zone</span>
        </div>
        <div>
          <small>Recovered</small>
          <strong>{e.recovered}</strong>
          <span>{degrees(e)}</span>
        </div>
      </div>
      <div className="ventMethod">
        {e.method} sampler {e.sampler} ·{" "}
        {e.months === "Pre"
          ? "Pre-eruption"
          : `${e.months} months after eruption`}
      </div>
      <p className="ventCaveat">
        The temperature field describes sampler recovery only. Sites, sampler
        designs and time underwater vary.
      </p>
      <div className="ventSelector">
        <button
          type="button"
          aria-label="Previous sample"
          disabled={!index}
          onClick={() => select(index - 1)}
        >
          <ChevronLeft />
        </button>
        <select
          aria-label="Recovery event"
          value={index}
          onChange={(ev) => select(Number(ev.target.value))}
        >
          {events.map((event, i) => (
            <option key={event.id} value={i}>
              {i + 1} / {events.length} · {event.id}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="Next sample"
          disabled={index === events.length - 1}
          onClick={() => select(index + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="ventScale">
        <span>{events[0].recovered.slice(0, 4)}</span>
        <strong>
          Found on {found} of {events.length} surfaces
        </strong>
        <span>{events.at(-1)?.recovered.slice(0, 4)}</span>
      </div>
      <fieldset
        className="ventMatrix"
        aria-label="Samples ordered by recovery date"
      >
        {events.map((s, i) => {
          const text = `${s.recovered} · ${s.id} · Count ${readings[i]?.count}`;
          return (
            <button
              key={s.id}
              type="button"
              aria-label={text}
              title={text}
              aria-pressed={i === index}
              data-found={Boolean(readings[i]?.count)}
              tabIndex={index === i ? 0 : -1}
              onKeyDown={(ev) => {
                const step = {
                  ArrowLeft: -1,
                  ArrowRight: 1,
                  Home: -i,
                  End: events.length - 1 - i,
                }[ev.key];
                if (step === undefined) return;
                ev.preventDefault();
                const next = Math.max(0, Math.min(events.length - 1, i + step));
                setIndex(next);
                ev.currentTarget.parentElement
                  ?.querySelectorAll("button")
                  [next].focus();
              }}
              onClick={() => select(i)}
            >
              <span />
            </button>
          );
        })}
      </fieldset>
      <div className="ventJump">
        <button
          type="button"
          disabled={!found}
          onClick={() => jump((i) => !!readings[i]?.count)}
        >
          ● Next positive
        </button>
        <button
          type="button"
          disabled={found === events.length}
          onClick={() => jump((i) => readings[i]?.count === 0)}
        >
          ○ Next zero
        </button>
        <button
          type="button"
          disabled={!totals.missing}
          onClick={() => jump((i) => events[i].temperature === null)}
        >
          Missing °C ({totals.missing})
        </button>
      </div>
      <button
        type="button"
        className="ventSave"
        disabled={logged}
        onClick={() => {
          diary.record({
            kind: "sample",
            label: `${category(e, r)} · ${e.id} · Count ${r.count}`,
            region: "East Pacific Rise",
            evidence,
          });
          if (!diary.warning) mark([...saved, r.id]);
        }}
      >
        {logged ? <Check /> : <BookOpen />}
        {logged ? "Saved in journal" : "Save sample to journal"}
      </button>
      {diary.warning && <p role="alert">{diary.warning}</p>}
      {r.name === "Riftia pachyptila" && (
        <p className="ventBio">
          How does an adult tubeworm eat without a mouth? Bacteria living inside
          it make its food. These counts don’t tell us the age of the animals.{" "}
          <a
            href="https://www2.whoi.edu/site/mullineauxlab/wp-content/uploads/sites/97/2019/10/Mullineaux_2014_MCEC_17.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Read the field guide ↗
          </a>
        </p>
      )}
      <details>
        <summary>All {e.rows.length} counts on this surface</summary>
        <p>
          Some categories share a scientific name. Their original identifiers
          keep them separate.
        </p>
        {[...e.rows]
          .sort((a, b) => b.count - a.count)
          .map((row) => (
            <button
              type="button"
              key={row.id}
              className="ventRow"
              aria-pressed={r.id === row.id}
              onClick={() => {
                choose(row.code);
                top.current?.focus();
                top.current?.closest("dialog")?.scrollTo(0, 0);
              }}
            >
              <span>{category(e, row)}</span>
              <b>{row.count}</b>
            </button>
          ))}
      </details>
      <details>
        <summary>Measurements &amp; source IDs</summary>
        <p>
          {e.locality} · {e.lat}°, {e.lon}° · Horizontal uncertainty{" "}
          {e.uncertainty} m
        </p>
        <p>
          {data.dataset} · {e.id}
          <br />
          {data.basis} · {r.status} · {r.id}
          <br />
          {r.taxon}
        </p>
        {Object.values(e.measurements).map((m) => (
          <p key={m.measurementType}>
            {m.measurementType} ·{" "}
            <strong>
              {m.measurementValue}{" "}
              {m.measurementUnit === "NA" ||
              m.measurementValue === "Pre" ||
              m.measurementValue === "nd"
                ? ""
                : m.measurementUnit}
            </strong>{" "}
            · {m.measurementDeterminedDate}
          </p>
        ))}
        <p>
          {totals.rows.toLocaleString("en-US")} count rows · {totals.present}{" "}
          positive · {totals.absent.toLocaleString("en-US")} zero ·{" "}
          {totals.names} distinct names · {totals.measurements} measurements
        </p>
        <p>
          {data.package} · Snapshot {data.revision}
        </p>
        {data.sha && (
          <p>
            Archive SHA-256 · {data.sha}
            <br />
            Verified {data.reviewedAt}
          </p>
        )}
      </details>
      <footer>
        {data.credit}
        {!synthetic && (
          <>
            <br />
            Grouped by recovery event for SeaWatch.
            <div>
              {[
                ["Archive", "10.15468/g5bwb9"],
                ["Counts", "10.26008/1912/bco-dmo.733173.2"],
                ["Events", "10.26008/1912/bco-dmo.733210.3"],
              ].map(([label, doi]) => (
                <a
                  key={doi}
                  href={`https://doi.org/${doi}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {label}
                  <ArrowUpRight />
                </a>
              ))}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                Licence
                <ArrowUpRight />
              </a>
            </div>
          </>
        )}
      </footer>
    </>
  );
}
