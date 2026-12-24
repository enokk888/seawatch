import { SavedNote } from "./Science";
import {
  type Ref,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  BookOpen,
  Expand,
  Clapperboard,
  ChevronLeft,
  ChevronRight,
  Download,
  Fish,
  MapPin,
  Sparkles,
  Waves,
  X,
  Trash2,
} from "lucide-react";
import { type Chapter, type Diary, heading, summary } from "./diary";
import { album, type Photo } from "./album";
import { Print, photoTitle } from "./Photography";
import hero from "./cinematic.webp";
import "./journal.css";

const stamp = (time: number) =>
  new Date(time).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
const labels = {
  footage: "Expedition archive",
  regional: "Regional evidence",
  map: "Reef map",
  sample: "Archived sample",
  place: "Stop",
  swim: "Exploration",
  moment: "Spontaneous",
  preview: "Preview",
  discovery: "Discovery",
};
const icons = {
  footage: Clapperboard,
  regional: BookOpen,
  map: MapPin,
  sample: BookOpen,
  place: MapPin,
  swim: Waves,
  moment: Sparkles,
  preview: Sparkles,
  discovery: Fish,
};

function Route({ chapter }: { chapter: Chapter }) {
  const stops = chapter.entries.filter((e) => e.kind === "place");
  const max = Math.max(0, ...stops.map((s) => s.depth ?? 0));
  const points = stops.map((s, i) => [
    stops.length === 1 ? 184 : 32 + (304 * i) / (stops.length - 1),
    s.depth
      ? 12 + (91 * s.depth) / max
      : s.label === "Seagrass meadow"
        ? 32
        : 82,
  ]);
  if (!points.length) return null;
  return (
    <div className="logRoute">
      <div>
        <b>Route sketch</b>
        <span>
          {max
            ? `Deepest stop · ${max} m`
            : (stops[0]?.region ?? "Gulf of Lion")}
        </span>
      </div>
      <svg
        viewBox="0 0 368 134"
        role="img"
        aria-label="Illustrated route in order of first visits"
      >
        <defs>
          <linearGradient id="logWater" x2="0" y2="1">
            <stop stopColor="#176278" />
            <stop offset="1" stopColor="#03182d" />
          </linearGradient>
        </defs>
        <rect width="368" height="134" fill="url(#logWater)" />
        {Array.from({ length: 15 }, (_, i) => (
          <path
            key={i}
            transform={`translate(0 ${i * 6 - 38})`}
            d="M-5 50 Q28 44 66 64 T151 82 Q200 63 249 101 T380 82"
            stroke="#88ede3"
            opacity=".17"
            fill="none"
          />
        ))}
        <path
          d="M0 98L45 80 70 100 130 102 185 128 231 111 282 125 368 91V134H0Z"
          fill="#001726"
          opacity=".72"
        />
        <polyline
          points={`12,9 ${points.map((p) => p.join(",")).join(" ")}`}
          stroke="#ffe0a2"
          strokeWidth="2"
          strokeDasharray="4 4"
          fill="none"
        />
        {points.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="11" fill="#abf9df" />
            <text
              x={x}
              y={y + 4}
              textAnchor="middle"
              fill="#012137"
              fontSize="12"
              fontWeight="bold"
            >
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <small>First visits · Schematic, not to scale</small>
    </div>
  );
}
async function download(page: HTMLElement, c: Chapter, photos: Photo[]) {
  const doc = document.implementation.createHTMLDocument(
    `SeaWatch · ${heading(c)}`,
  );
  const viewport = doc.createElement("meta");
  viewport.name = "viewport";
  viewport.content = "width=device-width, initial-scale=1";
  doc.head.append(viewport);
  const meta = doc.createElement("meta");
  meta.setAttribute("charset", "utf-8");
  doc.head.append(meta);
  const style = doc.createElement("style");
  style.textContent =
    "body{background:#042136;color:#ebfffd;font:17px/1.6 system-ui;max-width:780px;margin:auto;padding:5%;overflow-wrap:anywhere} .logHero{border-bottom:1px solid #85f3d45c;padding-bottom:1em}.logRoute{margin-top:2em}h2{font:42px Georgia;margin:.4em 0} img{max-width:100%;max-height:80vh}figure{margin:2em 0} svg{width:26px;vertical-align:middle;margin-right:1em}.logRoute svg{display:block;width:100%;margin:1em 0}.logRoute span,small{display:block;color:#9be5d9}.logItem{margin:1em 0}p{white-space:pre-wrap} a,summary{color:#9be5d9}details{font-size:15px;margin-block:1em;padding-inline-start:1em;border-left:2px solid #9be5d9}";
  doc.head.append(style);
  const copy = page.cloneNode(true) as HTMLElement;
  for (const el of copy.querySelectorAll("button,.logEdit,img,.proofRecord"))
    el.remove();
  const notes = doc.createElement("p");
  notes.textContent = c.notes;
  for (const d of copy.querySelectorAll("details")) d.open = true;
  copy.querySelector(".logStory")?.querySelector("p")?.after(notes);
  await Promise.all(
    photos.map(async (p, i) => {
      const reader = new FileReader();
      const img = doc.createElement("img");
      img.alt = p.caption;
      await new Promise<void>((resolve, reject) => {
        reader.onload = () => {
          img.src = String(reader.result);
          resolve();
        };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(p.image);
      });
      copy.querySelectorAll("figure")[i]?.prepend(img);
    }),
  );
  doc.body.append(copy);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["<!doctype html>", doc.documentElement.outerHTML], {
      type: "text/html;charset=utf-8",
    }),
  );
  link.download = `SeaWatch-dive-${c.started}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

function belongs(photo: Photo, chapter: Chapter) {
  return (
    photo.chapter === chapter.id &&
    photo.synthetic === chapter.synthetic &&
    photo.revision === chapter.revision
  );
}

function ChapterViewer({
  shots,
  initial,
  close,
}: {
  shots: Photo[];
  initial: number;
  close: () => void;
}) {
  const [position, move] = useState(initial);
  const photo = shots[position];
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    dialog.current?.showModal();
  }, []);
  function step(delta: number) {
    move((i) => (i + delta + shots.length) % shots.length);
    dialog.current?.scrollTo(0, 0);
  }
  return (
    <dialog
      className="chapterViewer"
      aria-label="Chapter photos"
      ref={dialog}
      onClose={close}
      onKeyDown={(event) => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <header>
        <button type="button" onClick={() => dialog.current?.close()}>
          <ChevronLeft />
          Back to journal
        </button>
        {shots.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous chapter photo"
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
            <span>
              {position + 1} / {shots.length}
            </span>
            <button
              type="button"
              aria-label="Next chapter photo"
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          </>
        )}
      </header>
      <div key={photo.id} aria-live="polite">
        <Print photo={photo} />
        <section>
          <small>
            {photo.synthetic ? "Synthetic demo" : "Illustrative scene"} ·{" "}
            {photo.scene} · {photo.light} · {stamp(photo.date)}
          </small>
          <h2>{photo.caption || photoTitle(photo)}</h2>
          {photo.moment && (
            <p>
              {photo.preview ? "Moment preview" : "Spontaneous moment"}
              {photo.caption && <> · {photoTitle(photo)}</>}
            </p>
          )}
          <SavedNote note={photo.evidence} />
        </section>
      </div>
    </dialog>
  );
}

export type OpenJournal = (
  photo?: Photo,
  finish?: () => void,
  chapter?: string,
) => boolean;
export function Journal({
  ref,
  diary,
  guide,
}: {
  ref: Ref<OpenJournal>;
  diary: Diary;
  guide: (kind: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const page = useRef<HTMLElement>(null);
  const [book, setBook] = useState<Chapter[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [index, select] = useState(0);
  const [error, warn] = useState("");
  const [loading, busy] = useState(false);
  const [confirm, ask] = useState(false);
  const [editing, edit] = useState(false);
  const c = book[index];
  const [view, inspect] = useState<number>();
  const [fromAlbum, returning] = useState(false);
  const shots = c ? photos.filter((p) => belongs(p, c)) : [];
  const cover = shots.find((p) => p.star) ?? shots[0];
  function turn(i: number) {
    select(i);
    ask(false);
    edit(false);
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  const [finishDive, setFinishDive] = useState<() => void>();
  const guided = !!finishDive && c?.id === diary.id;
  // Mobile keyboards may shrink only the visual viewport, leaving dvh unchanged.
  useLayoutEffect(() => {
    const box = dialog.current,
      view = window.visualViewport;
    if (!box || !view || !c?.id) return;
    const fit = () => {
      if (view.scale !== 1 || !box.open) return;
      box.style.setProperty("--book-height", `${view.height}px`);
      box.style.top = `${view.offsetTop}px`;
      box.style.bottom = `${Math.max(0, innerHeight - view.offsetTop - view.height)}px`;
      const field = document.activeElement;
      if (
        field instanceof HTMLElement &&
        box.contains(field) &&
        field.matches("textarea,input")
      ) {
        const rect = field.getBoundingClientRect();
        const header = box.querySelector("header")?.getBoundingClientRect();
        const top = header?.bottom ?? box.getBoundingClientRect().top;
        const bottom = box.getBoundingClientRect().bottom;
        if (rect.top < top || rect.bottom > bottom)
          box.scrollTop +=
            rect.top - top - Math.max(0, (bottom - top - rect.height) / 2);
      }
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
      box.style.removeProperty("--book-height");
      box.style.removeProperty("top");
      box.style.removeProperty("bottom");
    };
  }, [c?.id]);
  useImperativeHandle(ref, () => open);
  function open(photo?: Photo, finish?: () => void, chapter?: string) {
    const chapters = diary.read();
    const target = chapters.findIndex((item) =>
      photo ? belongs(photo, item) : item.id === (chapter ?? diary.id),
    );
    if ((photo || finish) && target < 0) return false;
    setFinishDive(() => finish);
    returning(!!photo);
    setBook(chapters);
    turn(Math.max(0, target));
    void loadPhotos();
    return true;
  }
  async function loadPhotos() {
    setPhotos([]);
    warn("");
    busy(true);
    dialog.current?.showModal();
    try {
      setPhotos(await album());
    } catch {
      warn("Could not load photos from this browser.");
    } finally {
      busy(false);
    }
  }
  function update(changes: Partial<Chapter>) {
    const next = { ...c, ...changes };
    diary.write(next);
    setBook(book.map((item) => (item === c ? next : item)));
  }
  const rename = c && (
    <>
      <button type="button" onClick={() => edit(!editing)}>
        {editing ? "Done" : "Rename chapter"}
      </button>
      {editing && (
        <input
          aria-label="Chapter title"
          maxLength={70}
          value={c.title}
          placeholder="Give this dive a name"
          onChange={(e) => update({ title: e.target.value })}
        />
      )}
    </>
  );
  return (
    <>
      <button
        type="button"
        className="logOpen"
        title="Expedition journal"
        aria-label="Expedition journal"
        aria-haspopup="dialog"
        onClick={() => open()}
      >
        <BookOpen />
      </button>
      <dialog
        className="logBook"
        data-guided={guided}
        aria-label="Expedition journal"
        ref={dialog}
        onClose={() => {
          setFinishDive(undefined);
          setPhotos([]);
          setBook([]);
          inspect(undefined);
        }}
        onCancel={(e) => {
          if (confirm) {
            e.preventDefault();
            ask(false);
          }
        }}
      >
        <header>
          {fromAlbum ? (
            <button
              type="button"
              className="backToPhoto"
              onClick={() => dialog.current?.close()}
            >
              <ChevronLeft />
              Back to photo
            </button>
          ) : (
            <>
              <BookOpen /> Expedition journal
            </>
          )}
          <button
            type="button"
            aria-label="Ocean encyclopedia"
            title="Ocean encyclopedia"
            className="ecoFromBook"
            onClick={() => guide("all")}
          >
            <Fish />
            <span>Encyclopedia</span>
          </button>
          <button
            type="button"
            aria-label="Close journal"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </header>
        {(diary.warning || error) && (
          <p role="alert">
            {diary.warning} {error}
          </p>
        )}
        {!c ? (
          <section className="logEmpty">
            <Waves />
            <h2>Your first chapter awaits</h2>
            <p>
              Enter the reef or deep canyon to start a chapter automatically.
              Photos and discoveries will appear here. Saved only in this
              browser.
            </p>
            <button
              type="button"
              onClick={() => {
                dialog.current?.close();
                if (location.hash === "#reef") location.reload();
                else location.hash = "reef";
              }}
            >
              Explore the reef <ChevronRight />
            </button>
          </section>
        ) : (
          <>
            <div className="logPages">
              <button
                type="button"
                aria-label="Older chapter"
                disabled={index >= book.length - 1}
                onClick={() => turn(index + 1)}
              >
                <ChevronLeft />
              </button>
              <select
                aria-label="Choose chapter"
                value={index}
                onChange={(e) => turn(+e.target.value)}
              >
                {book.map((item, i) => (
                  <option key={item.id} value={i}>
                    {book.length - i} · {heading(item)} · {stamp(item.started)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Newer chapter"
                disabled={!index}
                onClick={() => turn(index - 1)}
              >
                <ChevronRight />
              </button>
            </div>
            <article ref={page}>
              <div className="logHero">
                {cover ? <Print photo={cover} /> : <img src={hero} alt="" />}
                <div>
                  <small>
                    Chapter {String(book.length - index).padStart(2, "0")} ·{" "}
                    {c.synthetic ? "Synthetic demo" : "Illustrated dive"}
                  </small>
                  <h2>{heading(c)}</h2>
                  <span>
                    {stamp(c.started)} · {shots.length}{" "}
                    {shots.length === 1 ? "photo" : "photos"}
                    {cover?.preview ? " · Preview cover" : ""}
                  </span>
                </div>
              </div>
              <div className="logSpread">
                <section className="logStory">
                  <h3>From the dive</h3>
                  <p>{summary(c)}</p>
                  <div className="logEdit">
                    {!guided && rename}
                    {guided && (
                      <label htmlFor="firstNotes">
                        What did you notice about the coral?{" "}
                        <small>Optional</small>
                      </label>
                    )}
                    <textarea
                      id="firstNotes"
                      aria-label="Dive notes"
                      maxLength={4000}
                      rows={guided ? 2 : 4}
                      value={c.notes}
                      placeholder="What stayed with you from this dive?"
                      onChange={(e) => update({ notes: e.target.value })}
                    />
                    <small>
                      {diary.warning
                        ? "Check storage above"
                        : "Saved in this browser · Download to keep a copy"}
                    </small>
                    {guided && (
                      <button
                        className="finishDive"
                        type="button"
                        onClick={() => {
                          finishDive?.();
                          dialog.current?.close();
                        }}
                      >
                        Finish first dive <ChevronRight />
                      </button>
                    )}
                    {guided && rename}
                  </div>
                  {shots.length > 0 && (
                    <div className="logShots">
                      {shots.map((p, i) => (
                        <figure key={p.id}>
                          <button
                            type="button"
                            aria-label={`Open photo ${i + 1} · ${p.caption || photoTitle(p)}`}
                            aria-haspopup="dialog"
                            onClick={() => inspect(i)}
                          >
                            <Print photo={p} />
                            <Expand />
                          </button>
                          <figcaption>
                            {p.caption || photoTitle(p)}
                            {p.moment &&
                              (p.preview ? " · Preview" : " · Spontaneous")}
                            <SavedNote note={p.evidence} />
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  )}
                </section>
                <section>
                  <Route chapter={c} />
                  <div className="logTrail">
                    {c.entries.map((e, i) => {
                      const Icon = icons[e.kind];
                      return (
                        <div className="logItem" key={i}>
                          <Icon />
                          <div>
                            <small>
                              {labels[e.kind]}
                              {e.kind === "place"
                                ? " " +
                                  c.entries
                                    .slice(0, i + 1)
                                    .filter((s) => s.kind === "place").length
                                : ""}
                            </small>
                            {e.label}
                            {e.depth !== undefined ? ` · ${e.depth} m` : ""}
                            <SavedNote note={e.evidence} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </article>
            <footer>
              {confirm ? (
                <>
                  <span>
                    Delete this chapter and its notes? Album photos stay. A new
                    visit starts the next chapter.
                  </span>
                  <button type="button" onClick={() => ask(false)}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (diary.erase(c)) {
                        setBook(book.filter((item) => item !== c));
                        turn(0);
                      } else {
                        ask(false);
                        warn(diary.warning);
                      }
                    }}
                  >
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      if (page.current)
                        void download(page.current, c, shots).catch(() =>
                          warn("Could not download the chapter."),
                        );
                    }}
                  >
                    <Download />
                    Download chapter
                  </button>
                  <button
                    type="button"
                    aria-label="Delete chapter"
                    onClick={() => ask(true)}
                  >
                    <Trash2 />
                  </button>
                </>
              )}
            </footer>
          </>
        )}
      </dialog>
      {view !== undefined && shots[view] && (
        <ChapterViewer
          shots={shots}
          initial={view}
          close={() => inspect(undefined)}
        />
      )}
    </>
  );
}
