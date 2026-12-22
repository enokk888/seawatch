import { SavedNote } from "./Science";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Aperture,
  BookOpen,
  Camera,
  Images,
  Heart,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Download,
  Trash2,
  X,
  Sparkles,
  RotateCcw,
  Check,
} from "lucide-react";
import { moments } from "../../../../packages/science/moments";
import { crop, pan, original } from "../../../../packages/science/framing";
import {
  album,
  Changed,
  jpeg,
  printFrame,
  storePhoto,
  type Capture,
  type Photo,
  type Shutter,
} from "./album";
import "./photography.css";

type Draft = Capture & { date: number };
const formats = [
  ["Full", 0],
  ["3:2", 1.5],
  ["4:5", 0.8],
  ["1:1", 1],
] as const;
const when = (date: number) =>
  new Date(date).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const photoTitle = (p: Draft | Photo) =>
  p.moment ? moments[p.moment].name : (p.subject ?? p.scene);
export function Print({ photo }: { photo: Photo }) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(photo.image);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo.image]);
  return (
    <img ref={ref} alt={photo.caption || photoTitle(photo)} loading="lazy" />
  );
}
function download(image: Blob, date: number) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(image);
  link.download = `SeaWatch-${new Date(date).toISOString().replaceAll(":", "-")}.jpg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function Photography({
  openChapter,
  chapter,
  shutter,
  enabled,
  synthetic,
  revision,
}: {
  openChapter: (photo: Photo) => boolean;
  chapter: string;
  shutter: Shutter;
  enabled: boolean;
  synthetic: boolean;
  revision: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [draft, setDraft] = useState<Draft>();
  const [shots, setShots] = useState<Photo[]>([]);
  const [selected, select] = useState<Photo>();
  const [busy, working] = useState<"opening" | "encoding" | "saving" | false>(
    false,
  );
  const [error, warn] = useState("");
  const [caption, write] = useState("");
  const [star, favourite] = useState(false);
  const [confirm, ask] = useState(false);
  const [filter, show] = useState("All");
  const [grid, toggle] = useState(false);
  const [frame, setFrame] = useState(original);
  const [saved, toast] = useState(false);
  const subject = draft ?? selected;
  const current = shots.filter(
    (p) => filter === "All" || (filter === "Favourites" ? p.star : !!p.moment),
  );
  const cover = shots.find((p) => p.star) ?? shots[0];
  const index = current.findIndex((p) => p.id === selected?.id);
  function change(p?: Photo) {
    ask(false);
    select(p);
    warn("");
    write(p?.caption ?? "");
    favourite(p?.star ?? false);
  }
  useLayoutEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0;
  }, [selected, draft, error]);
  function close() {
    dialog.current?.close();
  }
  async function library() {
    toast(false);
    setDraft(undefined);
    change();
    show("All");
    setShots([]);
    working("opening");
    dialog.current?.showModal();
    try {
      setShots(await album());
    } catch {
      warn(
        "Could not open this browser’s photo storage. Check site permissions and try again.",
      );
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => toast(false), 3800);
    return () => clearTimeout(timer);
  }, [saved]);
  function take() {
    toast(false);
    change();
    setFrame(original);
    toggle(false);
    try {
      if (!shutter.current) throw Error();
      const picture = shutter.current();
      setDraft({ ...picture, date: Date.now() });
      dialog.current?.showModal();
    } catch {
      warn(
        "Camera unavailable. Wait for the 3D scene to load or retry the dive.",
      );
      dialog.current?.showModal();
    }
  }
  const camera = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!enabled) return;
    function key(e: KeyboardEvent) {
      if (
        e.key.toLowerCase() !== "p" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.repeat ||
        document.querySelector("dialog[open],:popover-open") ||
        e.target instanceof HTMLInputElement
      )
        return;
      e.preventDefault();
      camera.current?.click();
    }
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, [enabled]);
  useLayoutEffect(() => {
    if (output.current && draft)
      printFrame(
        output.current,
        draft.canvas,
        frame,
        synthetic,
        draft.evidence,
      );
  }, [frame, draft, synthetic]);
  const area = draft
    ? crop(draft.canvas.width, draft.canvas.height, frame)
    : undefined;
  function move(dx: number, dy: number) {
    if (draft)
      setFrame((f) => pan(draft.canvas.width, draft.canvas.height, f, dx, dy));
  }
  async function save(remove = false) {
    working(draft ? "encoding" : "saving");
    warn("");
    try {
      if (draft && output.current) {
        const { canvas, ...meta } = draft;
        const { width, height } = output.current;
        const image = await jpeg(output.current, true);
        working("saving");
        await storePhoto({
          ...meta,
          chapter,
          id: crypto.getRandomValues(new Uint32Array(4)).join("-"),
          image,
          star,
          caption: caption.trim(),
          synthetic,
          revision,
          version: 0,
          width,
          height,
        });
        close();
        toast(true);
      } else if (selected) {
        const updated = await storePhoto(
          { ...selected, caption: caption.trim(), star },
          remove,
        );
        setShots((old) =>
          remove
            ? old.filter((p) => p.id !== updated.id)
            : old.map((p) => (p.id === updated.id ? updated : p)),
        );
        change();
      }
    } catch (e) {
      warn(
        e instanceof Changed
          ? "This photo changed in another tab. Reopen the album to refresh."
          : "Could not save changes in this browser. Download the photo before closing, or check storage space.",
      );
    } finally {
      working(false);
    }
  }
  return (
    <>
      {enabled && (
        <button
          type="button"
          ref={camera}
          onClick={take}
          className="shutter"
          title="Take photo (P)"
          aria-keyshortcuts="P"
          aria-label="Take photo"
          aria-haspopup="dialog"
        >
          <Camera />
        </button>
      )}
      <button
        type="button"
        title="Expedition album"
        aria-label="Expedition album"
        aria-haspopup="dialog"
        onClick={library}
      >
        <Images />
      </button>
      {saved && (
        <button type="button" className="shotSaved" onClick={library}>
          <Check />
          Saved · View album
        </button>
      )}
      <dialog
        className="photoRoom"
        data-operation={busy || "ready"}
        aria-label={
          subject
            ? draft
              ? "Frame your photo"
              : "View photo"
            : "Expedition album"
        }
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
          else if (confirm) {
            e.preventDefault();
            ask(false);
          }
        }}
        onClose={() => {
          setDraft(undefined);
          change();
          setShots([]);
        }}
      >
        <div className="photoTop">
          {selected ? (
            <button type="button" onClick={() => change()} disabled={!!busy}>
              <ChevronLeft />
              Album
            </button>
          ) : (
            <span>
              <Aperture />
              SeaWatch
            </span>
          )}
          <button
            type="button"
            aria-label="Close photography"
            disabled={!!busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {subject ? (
          <div className="photoDesk">
            <div className="photoStage" inert={!!busy && !!draft}>
              {draft && area ? (
                <div
                  className="photoMat"
                  data-grid={grid}
                  style={{
                    aspectRatio: area.width / area.height,
                    width: `min(100%, ${(area.width / area.height) * 100}cqh)`,
                  }}
                >
                  <canvas
                    ref={output}
                    tabIndex={0}
                    aria-label="Photo crop. Use arrow keys or drag to reframe when zoomed."
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      drag.current = { x: e.clientX, y: e.clientY };
                    }}
                    onLostPointerCapture={() => {
                      drag.current = null;
                    }}
                    onPointerMove={(e) => {
                      const last = drag.current;
                      if (
                        !last ||
                        !e.currentTarget.hasPointerCapture(e.pointerId)
                      )
                        return;
                      move(
                        (e.clientX - last.x) / e.currentTarget.clientWidth,
                        (e.clientY - last.y) / e.currentTarget.clientHeight,
                      );
                      drag.current = { x: e.clientX, y: e.clientY };
                    }}
                    onKeyDown={(e) => {
                      if (!e.key.startsWith("Arrow")) return;
                      e.preventDefault();
                      move(
                        e.key === "ArrowLeft"
                          ? -0.05
                          : e.key === "ArrowRight"
                            ? 0.05
                            : 0,
                        e.key === "ArrowUp"
                          ? -0.05
                          : e.key === "ArrowDown"
                            ? 0.05
                            : 0,
                      );
                    }}
                  />
                </div>
              ) : (
                selected && <Print photo={selected} />
              )}
            </div>
            <div className="photoNotes">
              <div className="photoKicker">
                {draft ? "Frame your photo" : "Expedition album"}
              </div>
              <h2>{photoTitle(subject)}</h2>
              {subject.moment && (
                <div className="photoMoment">
                  <Sparkles />
                  {subject.preview
                    ? "Moment preview"
                    : "Spontaneous moment"} · {subject.scene}
                </div>
              )}
              <p>
                {subject.subject && !subject.moment && (
                  <>
                    {subject.scene}
                    <br />
                  </>
                )}
                {subject.light} · {when(subject.date)}
                <br />
                {(selected?.synthetic ?? synthetic)
                  ? "Synthetic demo"
                  : "Illustrative scene"}{" "}
                · {area?.width ?? selected?.width} ×{" "}
                {area?.height ?? selected?.height}
              </p>
              <SavedNote note={subject.evidence} />
              {selected?.chapter && (
                <button
                  type="button"
                  className="photoChapter"
                  disabled={!!busy || confirm}
                  aria-haspopup="dialog"
                  onClick={() => {
                    if (!openChapter(selected))
                      warn(
                        "This dive chapter is unavailable in this browser. Your photo is still in the album.",
                      );
                    else warn("");
                  }}
                >
                  <BookOpen /> Open dive chapter <ChevronRight />
                </button>
              )}
              {draft && (
                <>
                  <div className="photoRatios" inert={!!busy}>
                    {formats.map(([name, ratio]) => (
                      <button
                        type="button"
                        key={name}
                        aria-pressed={frame.ratio === ratio}
                        onClick={() => setFrame((f) => ({ ...f, ratio }))}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <div className="photoZoom" inert={!!busy}>
                    <button
                      type="button"
                      title="Composition grid"
                      aria-label="Composition grid"
                      aria-pressed={grid}
                      onClick={() => toggle(!grid)}
                    >
                      <Grid3X3 />
                    </button>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step=".05"
                      aria-label="Photo zoom"
                      value={frame.zoom}
                      onChange={(e) =>
                        setFrame({ ...frame, zoom: +e.target.value })
                      }
                    />
                    <span>{frame.zoom.toFixed(1)}×</span>
                    <button
                      type="button"
                      aria-label="Reset crop"
                      title="Reset crop"
                      onClick={() => setFrame(original)}
                    >
                      <RotateCcw />
                    </button>
                  </div>
                  <small>
                    Zoom in, then drag or use the arrow keys to frame your shot.
                  </small>
                </>
              )}
              <div className="photoCaption">
                <input
                  aria-label="Photo caption"
                  placeholder="Add a caption…"
                  maxLength={140}
                  value={caption}
                  disabled={!!busy}
                  onChange={(e) => write(e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Favourite photo"
                  aria-pressed={star}
                  disabled={!!busy}
                  onClick={() => favourite(!star)}
                >
                  <Heart fill={star ? "currentColor" : "none"} />
                </button>
              </div>
              {confirm ? (
                <div className="photoActions">
                  <span>Delete this photo?</span>
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() => ask(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    className="photoDanger"
                    onClick={() => save(true)}
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <div className="photoActions">
                  <button
                    type="button"
                    className="photoSave"
                    disabled={!!busy}
                    onClick={() => save()}
                  >
                    {busy
                      ? busy === "encoding"
                        ? "Preparing photo…"
                        : "Saving…"
                      : draft
                        ? "Save to album"
                        : "Save changes"}
                  </button>
                  <button
                    type="button"
                    disabled={!!busy}
                    aria-label="Download JPEG"
                    title="Download JPEG"
                    onClick={async () => {
                      try {
                        if (selected) download(selected.image, subject.date);
                        else if (output.current)
                          download(await jpeg(output.current), subject.date);
                      } catch {
                        warn("Could not create the JPEG. Please retry.");
                      }
                    }}
                  >
                    <Download />
                  </button>
                  {selected && (
                    <button
                      type="button"
                      disabled={!!busy}
                      aria-label="Delete photo"
                      onClick={() => ask(true)}
                    >
                      <Trash2 />
                    </button>
                  )}
                </div>
              )}
              {draft ? (
                <button
                  className="returnDive"
                  disabled={!!busy}
                  type="button"
                  onClick={close}
                >
                  Back to dive
                </button>
              ) : (
                current.length > 1 && (
                  <div className="photoPaging">
                    <button
                      type="button"
                      aria-label="Previous photo"
                      disabled={!!busy}
                      onClick={() =>
                        change(
                          current[
                            (index + current.length - 1) % current.length
                          ],
                        )
                      }
                    >
                      <ChevronLeft />
                    </button>
                    {index + 1} / {current.length}
                    <button
                      type="button"
                      aria-label="Next photo"
                      disabled={!!busy}
                      onClick={() =>
                        change(current[(index + 1) % current.length])
                      }
                    >
                      <ChevronRight />
                    </button>
                  </div>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="albumBody">
            <div className="albumCover">
              {cover && (
                <div aria-hidden="true">
                  <Print photo={cover} />
                </div>
              )}
              <div className="photoKicker">Personal collection</div>
              <h2>Expedition album</h2>
              <p>
                {shots.length} {shots.length === 1 ? "photo" : "photos"} ·
                Stored only in this browser. Download favourites to keep a copy.
              </p>
            </div>
            {shots.length > 0 && (
              <div className="photoRatios" inert={!!busy}>
                {["All", "Favourites", "Moments"].map((f) => (
                  <button
                    type="button"
                    key={f}
                    aria-pressed={filter === f}
                    onClick={() => show(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}
            {busy ? (
              <p role="status">Opening album…</p>
            ) : !current.length && !error ? (
              <div className="albumEmpty">
                <Camera />
                <h3>
                  {shots.length
                    ? "No photos in this view"
                    : "Your first dive photo"}
                </h3>
                <p>
                  {!shots.length
                    ? "Use the camera or press P while exploring the reef, swimming or descending into the canyon."
                    : filter === "Favourites"
                      ? "Tap the heart and save your changes."
                      : "Capture a passing visitor or a glow in the water."}
                </p>
                {!shots.length &&
                  (enabled ? (
                    <button type="button" className="photoSave" onClick={close}>
                      Back to dive
                    </button>
                  ) : (
                    <a className="photoSave" href="#reef">
                      Explore in 3D
                    </a>
                  ))}
              </div>
            ) : (
              <div className="photoShelf">
                {current.map((p) => (
                  <button type="button" key={p.id} onClick={() => change(p)}>
                    <Print photo={p} />
                    {p.moment && (
                      <small className="momentTag">
                        {p.preview ? "Preview" : "Spontaneous"}
                      </small>
                    )}
                    <span>
                      {p.star && <Heart fill="currentColor" />}
                      {p.moment && <Sparkles />}
                      {p.caption || photoTitle(p)}
                    </span>
                    <small>{when(p.date)}</small>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
