/// <reference types="vite/client" />
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Plus,
  X,
  Upload,
  Download,
  MapPin,
  Save,
  Trash2,
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";
import { load, statusLabels } from "../../../../packages/contracts";
import {
  type Entry,
  type Investigation,
  investigation,
  parseBook,
  shareCopy,
  restoreQuery,
} from "../../../../packages/contracts/notebook";
import { validView, depthBands } from "../../../../packages/science";
import { library, commit, Conflict } from "./store";
import "./notebook.css";

function fresh(): Investigation {
  const now = new Date().toISOString();
  return {
    schemaVersion: 2,
    id: crypto.randomUUID(),
    title: "",
    hypothesis: "",
    notes: "",
    entries: [],
    createdAt: now,
    modifiedAt: now,
  };
}
const format = (n: number) => n.toLocaleString("en-US");
const limit = 2 * 1024 * 1024;
function download(book: Investigation) {
  const blob = new Blob([JSON.stringify(book, null, 2)], {
    type: "application/json",
  });
  if (blob.size > limit) throw Error("Too large");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "seawatch-investigation.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Comparison({ entries }: { entries: Entry[] }) {
  const rows = [
    [
      "In saved area",
      ...entries.map((e) => (e.area ? format(e.area.records) : "—")),
    ],
    ["All filtered", ...entries.map((e) => format(e.summary.records))],
    ["Coral detected", ...entries.map((e) => format(e.summary.positive))],
    ["Reported absence", ...entries.map((e) => format(e.summary.absence))],
    ["Needs review", ...entries.map((e) => format(e.summary.review))],
    ["Missing depth", ...entries.map((e) => format(e.summary.missing))],
    ["Accepted dives", ...entries.map((e) => format(e.summary.events))],
  ];
  return (
    <div className="nbCompare">
      <table>
        <caption>Compare saved selections</caption>
        <thead>
          <tr>
            <th scope="col">Survey totals</th>
            {entries.map((e, i) => (
              <th key={e.savedAt + i} scope="col">
                {e.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...counts]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {counts.map((n, i) => (
                <td key={entries[i].savedAt + i}>{n}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Only the first row is limited to the saved map bounds. Other rows
        include all filtered records. Sampling effort varies. Counts cannot
        establish changes in population.
      </p>
      {entries[0].releaseId !== entries[1].releaseId && (
        <p className="warning">These selections use different snapshots.</p>
      )}
    </div>
  );
}
function Card({
  item,
  change,
  remove,
  visit,
  compare,
  checked,
}: {
  item: Entry;
  change: (v: Entry) => void;
  remove: () => void;
  visit: () => void;
  compare: () => void;
  checked: boolean;
}) {
  const { query: q, record: r } = item;
  return (
    <article>
      <div className="nbRow">
        <label className="nbCheck">
          <input type="checkbox" checked={checked} onChange={compare} /> Compare
        </label>
        <button
          type="button"
          onClick={remove}
          aria-label={`Remove ${item.label}`}
        >
          <Trash2 /> Remove
        </button>
      </div>
      <input
        aria-label="Selection name"
        maxLength={120}
        value={item.label}
        onChange={(e) => change({ ...item, label: e.target.value })}
      />
      <p className="nbCoord">
        <MapPin /> {q.y.toFixed(5)}° N · {q.x.toFixed(5)}° E · {q.layer}
      </p>
      {item.synthetic && <b className="warning">Synthetic demo</b>}
      {item.area && (
        <p>
          <b>{format(item.area.records)} inside saved area</b>
          <br />
          {item.area.south.toFixed(4)}–{item.area.north.toFixed(4)}° N ·{" "}
          {item.area.west.toFixed(4)}–{item.area.east.toFixed(4)}° E
        </p>
      )}
      {r && (
        <p>
          #{r.id} · {r.date} · {r.dive} · {statusLabels[r.status]} ·{" "}
          {r.depth === null ? "Depth unrecorded" : `${r.depth} m`}
        </p>
      )}
      <p>
        {[
          q.cruise,
          q.year,
          q.dive,
          depthBands.find((b) => b.id === q.depth)?.name,
        ]
          .filter(Boolean)
          .join(" · ")}
        <br />
        {format(item.summary.records)} filtered records ·{" "}
        {format(item.summary.missing)} without depth
      </p>
      {q.cells.length > 0 && (
        <p>
          {q.grid} m grid · cells {q.cells.join(" / ")}
        </p>
      )}
      <textarea
        aria-label="Selection annotation"
        placeholder="What stands out here?"
        rows={2}
        maxLength={20000}
        value={item.annotation}
        onChange={(e) => change({ ...item, annotation: e.target.value })}
      />
      <div className="nbRow">
        <button type="button" onClick={visit}>
          Open pinned map <ArrowUpRight />
        </button>
        <small>{item.savedAt.slice(0, 10)}</small>
      </div>
      <details>
        <summary>Sources · {item.releaseId.slice(0, 10)}</summary>
        <p>Snapshot {item.releaseId}</p>
        {item.citations.map((c) => (
          <p key={c.source}>
            {c.source} · {c.version}
            <br />
            {c.citation}
          </p>
        ))}
        <p>
          Layers · {q.show.map((s) => statusLabels[s]).join(", ") || "None"}
        </p>
        {r && <p>Original rows · {r.members.join(", ")}</p>}
      </details>
    </article>
  );
}
export function Notebook({
  selection,
  close,
}: {
  selection?: Entry;
  close?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [books, setBooks] = useState<Investigation[]>([]);
  const [book, setBook] = useState(fresh);
  const [dirty, setDirty] = useState(false);
  const [busy, wait] = useState(true);
  const [message, tell] = useState("Opening local notebook…");
  const [include, consent] = useState(false);
  const [pair, pairUp] = useState<number[]>([]);
  const [offline, ready] = useState(false);
  const current = books.find((v) => v.id === book.id);
  const canLeave = () =>
    !dirty || window.confirm("Discard your unsaved notebook changes?");
  function useBook(v: Investigation) {
    setBook(v);
    setDirty(false);
    pairUp([]);
    consent(false);
    tell("");
  }
  useEffect(() => {
    if (close) dialog.current?.showModal();
    let live = true;
    library()
      .then((values) => {
        if (!live) return;
        setBooks(values);
        if (values.length) setBook(values[0]);
        tell("");
      })
      .catch(() =>
        tell("Browser storage unavailable. Export a file to keep your work."),
      )
      .finally(() => {
        if (live) wait(false);
      });
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/notebook-worker.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          if (live) ready(true);
        })
        .catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [close]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  function edit(changes: Partial<Investigation>) {
    setBook({ ...book, ...changes });
    setDirty(true);
    tell("");
  }
  async function save() {
    const parsed = investigation.safeParse({
      ...book,
      modifiedAt: new Date().toISOString(),
    });
    if (!parsed.success) {
      tell("Give the investigation and each selection a name.");
      return;
    }
    const updated = parsed.data;
    if (new Blob([JSON.stringify(updated, null, 2)]).size > limit) {
      tell("Investigation exceeds 2 MiB. Shorten notes or remove a selection.");
      return;
    }
    wait(true);
    try {
      await commit(updated, current?.modifiedAt);
      setBooks([updated, ...books.filter((v) => v.id !== updated.id)]);
      setBook(updated);
      setDirty(false);
      tell("Saved on this device.");
    } catch (e) {
      tell(
        e instanceof Conflict
          ? "Changed in another tab. Export your edits before reloading."
          : "Could not save. Export a file to keep your changes.",
      );
    } finally {
      wait(false);
    }
  }
  async function importFile(f: File) {
    if (!canLeave()) return;
    wait(true);
    try {
      if (f.size > limit) throw Error();
      const value = parseBook(JSON.parse(await f.text()));
      useBook({ ...value, id: crypto.randomUUID() });
      setDirty(true);
      tell("Imported as a new draft. Review its contents before saving.");
    } catch {
      tell("Cannot import. Choose a valid SeaWatch JSON file up to 2 MiB.");
    } finally {
      wait(false);
    }
  }
  async function erase() {
    if (
      !current ||
      !window.confirm(
        `Delete “${current.title}” and its local notes? This cannot be undone.`,
      )
    )
      return;
    wait(true);
    try {
      await commit(current, current.modifiedAt, true);
      const rest = books.filter((v) => v.id !== current.id);
      setBooks(rest);
      useBook(rest[0] ?? fresh());
      tell("Investigation deleted.");
    } catch {
      tell("Could not delete. Reload to check the latest saved version.");
    } finally {
      wait(false);
    }
  }
  async function visit(item: Entry) {
    if (dirty) {
      tell("Save your edits before opening a map.");
      return;
    }
    wait(true);
    try {
      const pack = await load(item.releaseId);
      const query = restoreQuery(item);
      if (pack.synthetic !== item.synthetic || !validView(query, pack))
        throw Error();
      location.assign(`?${query}`);
    } catch {
      tell(
        "Pinned release or selection unavailable. Your saved notes and citations are still here.",
      );
    } finally {
      wait(false);
    }
  }
  function exportBook() {
    try {
      download(shareCopy(investigation.parse(book), include));
      consent(false);
      tell(
        include
          ? "Exported with private writing."
          : "Exported without hypothesis, notes or annotations.",
      );
    } catch {
      tell("Check names and the 2 MiB investigation limit before exporting.");
    }
  }
  function leave() {
    if (!busy && canLeave()) {
      if (close) {
        dialog.current?.close();
        close();
      } else location.assign("/");
    }
  }
  const content = (
    <div className="nbBody">
      <div className="nbTop">
        <h1>
          <BookOpen /> Research notebook
        </h1>
        <button type="button" disabled={busy} onClick={leave}>
          {close ? "Close" : "Canyon atlas"}
          <X />
        </button>
      </div>
      <div className="nbFeedback" role="status">
        {message ||
          (dirty
            ? "Unsaved changes"
            : offline
              ? "Offline notebook ready"
              : "Local to this browser")}
      </div>
      <fieldset disabled={busy} className="nbGrid">
        <legend className="sr">Investigation workspace</legend>
        <div className="nbLibrary">
          <div className="nbRow">
            <h2>Investigations</h2>
            <button
              type="button"
              onClick={() => {
                if (canLeave()) useBook(fresh());
              }}
            >
              <Plus /> New
            </button>
          </div>
          {books.map((v) => (
            <button
              type="button"
              key={v.id}
              aria-pressed={v.id === book.id}
              onClick={() => {
                if (canLeave()) useBook(v);
              }}
            >
              {v.title}
              <small>
                {v.entries.length} saved · {v.modifiedAt.slice(0, 10)}
              </small>
            </button>
          ))}
          <details
            className="nbFiles"
            open={!matchMedia("(max-width:760px)").matches}
          >
            <summary>Files &amp; privacy</summary>
            <div className="nbPrivacy">
              <LockKeyhole /> Browser storage
              <p>
                Clearing site data removes local work. Export a backup with
                notes to keep a full copy.
              </p>
              {offline && (
                <a href="?view=notebook" target="_blank" rel="noreferrer">
                  Open offline notebook ↗
                </a>
              )}
            </div>
            <input
              hidden
              ref={file}
              type="file"
              accept=".json,application/json"
              aria-label="Investigation file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void importFile(f);
              }}
            />
            <button type="button" onClick={() => file.current?.click()}>
              <Upload />
              Import JSON
            </button>
            <button type="button" onClick={exportBook}>
              <Download />
              Export JSON
            </button>
            <label className="nbCheck">
              <input
                type="checkbox"
                checked={include}
                onChange={(e) => consent(e.target.checked)}
              />
              Include private writing
            </label>
            <p>
              Titles, selection names, locations, filters and record IDs are
              always included.
            </p>
            {current && (
              <button type="button" className="nbDelete" onClick={erase}>
                <Trash2 />
                Delete investigation
              </button>
            )}
          </details>
        </div>
        <div className="nbEditor">
          <label>
            Investigation title
            <input
              maxLength={120}
              value={book.title}
              placeholder="Name your investigation"
              onChange={(e) => edit({ title: e.target.value })}
            />
          </label>
          <label>
            Hypothesis
            <textarea
              rows={2}
              maxLength={20000}
              placeholder="What do you want to test?"
              value={book.hypothesis}
              onChange={(e) => edit({ hypothesis: e.target.value })}
            />
          </label>
          <label>
            Research notes
            <textarea
              rows={4}
              maxLength={20000}
              placeholder="Evidence, limitations and next questions…"
              value={book.notes}
              onChange={(e) => edit({ notes: e.target.value })}
            />
          </label>
          <div className="nbRow nbActions">
            <button type="button" className="nbSave" onClick={save}>
              <Save /> Save investigation
            </button>
            {current && dirty && (
              <button
                type="button"
                onClick={() => {
                  if (canLeave()) useBook(current);
                }}
              >
                Discard edits
              </button>
            )}
          </div>
          <div className="nbRow">
            <h2>Evidence · {book.entries.length}</h2>
            {selection && (
              <button
                type="button"
                disabled={
                  book.entries.length >= 100 ||
                  book.entries.some(
                    (item) => item.savedAt === selection.savedAt,
                  )
                }
                onClick={() => {
                  edit({ entries: [selection, ...book.entries] });
                  pairUp([]);
                }}
              >
                <Plus /> Add{" "}
                {selection.query.frontier && selection.annotation
                  ? "question"
                  : selection.record
                    ? "observation"
                    : selection.query.cruise === "CALADU_2021" &&
                        selection.query.dive
                      ? "dive"
                      : "map view"}
              </button>
            )}
          </div>
          {selection && <small>Current selection · {selection.label}</small>}
          {!book.entries.length && (
            <p>
              Open the notebook from a canyon map, observation or expedition
              date to add evidence. Choose two saved selections to compare.
            </p>
          )}
          {pair.length === 2 && (
            <Comparison entries={pair.map((i) => book.entries[i])} />
          )}
          <div className="nbCards">
            {book.entries.map((item, i) => (
              <Card
                key={item.savedAt + i}
                item={item}
                checked={pair.includes(i)}
                compare={() =>
                  pairUp(
                    pair.includes(i)
                      ? pair.filter((n) => n !== i)
                      : [...pair.slice(-1), i],
                  )
                }
                change={(v) =>
                  edit({
                    entries: book.entries.map((x, j) => (i === j ? v : x)),
                  })
                }
                visit={() => visit(item)}
                remove={() => {
                  edit({ entries: book.entries.filter((_, j) => i !== j) });
                  pairUp([]);
                }}
              />
            ))}
          </div>
        </div>
      </fieldset>
    </div>
  );
  return close ? (
    createPortal(
      <dialog
        className="nb"
        ref={dialog}
        aria-label="Research notebook"
        onCancel={(e) => {
          e.preventDefault();
          leave();
        }}
      >
        {content}
      </dialog>,
      document.body,
    )
  ) : (
    <div className="nb nbPage">{content}</div>
  );
}
