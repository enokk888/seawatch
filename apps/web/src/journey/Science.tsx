import type { Diary } from "./diary";
import {
  type Ref,
  useImperativeHandle,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  CircleHelp,
  Layers3,
  Microscope,
  ScanLine,
  X,
} from "lucide-react";
import {
  evidenceSchema,
  type EvidenceNote,
} from "../../../../packages/science/evidence";
import "./science.css";

function Source({ note: n }: { note: EvidenceNote }) {
  return (
    <>
      {n.method && <div className="proofMethod">{n.method}</div>}
      {n.source && (
        <div className="proofLinks">
          {n.route && (
            <a
              className="proofRecord"
              href={n.route}
              target="_blank"
              rel="noreferrer"
            >
              Open pinned data <ArrowUpRight />
            </a>
          )}
          {n.url ? (
            <a href={n.url} target="_blank" rel="noreferrer">
              {n.source} <ArrowUpRight />
            </a>
          ) : (
            <span>{n.source}</span>
          )}
        </div>
      )}
      {(n.credit || n.revision || n.record) && (
        <details className="proofRef">
          <summary>Source details</summary>
          {n.record && <div>{n.record}</div>}
          {n.credit && <div>{n.credit}</div>}
          {n.revision && <div>Snapshot · {n.revision}</div>}
        </details>
      )}
    </>
  );
}

export function SavedNote({
  note,
  showTitle = true,
}: {
  note?: EvidenceNote;
  showTitle?: boolean;
}) {
  if (!note) return null;
  const parsed = evidenceSchema.safeParse(note);
  if (!parsed.success) return <small>Evidence unavailable</small>;
  const n = parsed.data;
  return (
    <details className="savedScience" data-origin={n.origin}>
      <summary>
        {[n.origin, n.date, n.depth].filter(Boolean).join(" · ")}
      </summary>
      <div>
        {showTitle && <strong>{n.title}</strong>}
        <p>{n.fact}</p>
        <p>{n.art}</p>
        <p>{n.limit}</p>
        <Source note={n} />
      </div>
    </details>
  );
}

export function Science({
  diary,
  swimming,
  launch,
  onReturn,
  read,
  inline = false,
  map,
  region,
  samples,
  archive,
}: {
  diary?: Diary;
  swimming?: boolean;
  launch?: Ref<() => void>;
  onReturn?: () => void;
  read: () => EvidenceNote;
  inline?: boolean;
  map?: () => void;
  region?: { label: string; open: () => void };
  samples?: () => void;
  archive?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [dock, mount] = useState<HTMLElement | null>(null);
  const [note, show] = useState<EvidenceNote>();
  const [message, report] = useState("");
  useEffect(() => {
    if (!note || !swimming) return;
    const url = location.href;
    history.pushState({ ...history.state, seaEvidence: true }, "");
    function back() {
      show(undefined);
      ref.current?.close();
    }
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("popstate", back);
      if (location.href === url && history.state?.seaEvidence) history.back();
    };
  }, [note, swimming]);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (inline) return;
    mount(document.getElementById("scienceDock"));
    function key(e: KeyboardEvent) {
      if (
        e.key.toLowerCase() !== "i" ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open],:popover-open") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      e.preventDefault();
      trigger.current?.click();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [inline]);
  function open() {
    report("");
    show(read());
    ref.current?.showModal();
    if (ref.current) ref.current.scrollTop = 0;
  }
  useImperativeHandle(launch, () => open);
  const button = (
    <button
      className="scienceKey"
      type="button"
      ref={trigger}
      title={
        inline ? "Science behind this depth" : "Science behind this scene (I)"
      }
      aria-label="Science behind this scene"
      aria-keyshortcuts={inline ? undefined : "I"}
      aria-haspopup="dialog"
      onClick={open}
    >
      <Microscope />
      <span>Science</span>
    </button>
  );
  return (
    <>
      {inline ? button : dock && createPortal(button, dock)}
      {createPortal(
        <dialog
          className="scienceSheet"
          data-swimming={swimming}
          aria-label="Science behind this scene"
          ref={ref}
          onClose={(event) => {
            // A portal still bubbles through the parent research dive in React.
            event.stopPropagation();
            // A queued close can arrive after a rapid reopen via browser Back.
            if (event.currentTarget.open) return;
            show(undefined);
            onReturn?.();
          }}
          onPointerUp={(e) => {
            if (e.target === e.currentTarget) ref.current?.close();
          }}
        >
          <div className="proofPage" data-origin={note?.origin}>
            <div className="proofTop">
              <span>
                <Microscope /> Behind the scene
              </span>
              <button
                type="button"
                aria-label="Return to scene"
                onClick={() => ref.current?.close()}
              >
                <X />
              </button>
            </div>
            {note && (
              <>
                <div className="proofHeading">
                  <div className="proofTag">{note.origin}</div>
                  <h2>{note.title}</h2>
                  {(note.depth || note.date) && (
                    <div className="proofNumbers">
                      {note.depth && (
                        <div>
                          <small>
                            {note.title === "Beyond the survey"
                              ? "Grid depth"
                              : note.title === "Water temperature"
                                ? "Model level"
                                : "Record depth"}
                          </small>
                          {note.depth}
                        </div>
                      )}
                      {note.date && (
                        <div>
                          <small>Source date</small>
                          {note.date}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {map && (
                  <button className="reefLaunch" type="button" onClick={map}>
                    Explore reef map ↗
                  </button>
                )}
                {region && (
                  <button
                    className="reefLaunch"
                    type="button"
                    onClick={region.open}
                  >
                    Explore {region.label} ↗
                  </button>
                )}
                {samples && (
                  <button
                    type="button"
                    className="ventLaunch"
                    onClick={samples}
                  >
                    Explore vent samples ↗
                  </button>
                )}
                {archive && (
                  <button
                    type="button"
                    className="ventLaunch"
                    onClick={archive}
                  >
                    Watch Mariana footage ↗
                  </button>
                )}
                <div className="proofFacts">
                  <section>
                    <ScanLine />
                    <div>
                      <h3>
                        {note.origin === "Fiction"
                          ? "Story context"
                          : note.origin === "Needs review"
                            ? "Survey status"
                            : "What we know"}
                      </h3>
                      <p>{note.fact}</p>
                    </div>
                  </section>
                  <section>
                    <Layers3 />
                    <div>
                      <h3>How we made it</h3>
                      <p>{note.art}</p>
                    </div>
                  </section>
                  <section>
                    <CircleHelp />
                    <div>
                      <h3>What we can’t infer</h3>
                      <p>{note.limit}</p>
                    </div>
                  </section>
                </div>
                <Source note={note} />
                {swimming &&
                  diary &&
                  (message ? (
                    <p role="status">{message}</p>
                  ) : (
                    <button
                      className="keepWater"
                      type="button"
                      onClick={() => report(diary.keep(note))}
                    >
                      Keep in journal
                    </button>
                  ))}
                <button
                  className="proofBack"
                  type="button"
                  onClick={() => ref.current?.close()}
                >
                  {swimming ? "Back to swimming" : "Back to my view"}
                </button>
              </>
            )}
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
