import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Scan,
  X,
} from "lucide-react";
import {
  observationGrids,
  type ObservationGrids,
  type Region,
} from "../../../../packages/contracts/life";
import { openSite, picture, unzip } from "../life/load";
import { specimens, type Specimen } from "./specimens";
import { Plate } from "./Plate";
import { album, type Photo } from "./album";
import { Print } from "./Photography";
import { heading, type Diary, type Chapter } from "./diary";
import "./encyclopedia.css";

type Data = { region: Region; revision: string; grids?: string; world: string };
type Cell = ObservationGrids[string]["cells"][number];
const fmt = (n: number) => n.toLocaleString("en");
function WorldCells({ data, id }: { data: Data; id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cells, set] = useState<Cell[]>([]);
  const [bad, fail] = useState(false);
  const [index, select] = useState(0);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!data.grids) throw Error();
      const g = observationGrids.parse(await (await unzip(data.grids)).json())[
        id
      ];
      if (!active) return;
      if (!g) throw Error();
      const image = await picture(data.world);
      try {
        const ctx = ref.current?.getContext("2d");
        if (!active) return;
        if (!ctx) throw Error();
        ctx.filter = "grayscale(90%)";
        ctx.drawImage(image, 0, 0, 1536, 768);
        ctx.filter = "none";
        ctx.fillStyle = "#00233caa";
        ctx.fillRect(0, 0, 1536, 768);
        ctx.fillStyle = "#ffcc72";
        for (const [x, y] of g.cells) ctx.fillRect(x * 6, (127 - y) * 6, 6, 6);
        set(g.cells);
      } finally {
        image.close();
      }
    }
    load().catch(() => {
      if (active) fail(true);
    });
    return () => {
      active = false;
    };
  }, [data, id, attempt]);
  const cell = cells[index];
  const url = `https://api.obis.org/v3/occurrence/grid/3?taxonid=${id}`;
  return (
    <section className="ecoWorld">
      <h3>Recorded worldwide</h3>
      {bad ? (
        <p role="alert">
          Worldwide cells unavailable for this snapshot.{" "}
          {data.grids && (
            <button
              type="button"
              onClick={() => {
                fail(false);
                retry(attempt + 1);
              }}
            >
              Retry map
            </button>
          )}
        </p>
      ) : (
        <>
          <div className="ecoMap">
            <canvas
              width="1536"
              height="768"
              ref={ref}
              aria-label="World map of OBIS cells. Use the controls below to read each location."
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - r.left) / r.width) * 256,
                  y = 128 - ((e.clientY - r.top) / r.height) * 128;
                let min = Infinity,
                  at = 0;
                cells.forEach(([a, b], i) => {
                  const d = Math.hypot(a + 0.5 - x, b + 0.5 - y);
                  if (d < min) {
                    min = d;
                    at = i;
                  }
                });
                select(at);
              }}
            />
            {cell && (
              <i
                style={{
                  left: `${((cell[0] + 0.5) / 256) * 100}%`,
                  top: `${((127.5 - cell[1]) / 128) * 100}%`,
                }}
              />
            )}
          </div>
          {cell ? (
            <>
              <div className="ecoCoord">
                <button
                  type="button"
                  aria-label="Previous cell"
                  onClick={() =>
                    select((index + cells.length - 1) % cells.length)
                  }
                >
                  <ChevronLeft />
                </button>
                <div aria-live="polite">
                  <b>{fmt(cell[2])} records</b> · Cell {index + 1} of{" "}
                  {fmt(cells.length)}
                  <br />
                  Centre {((cell[1] * 360) / 256 - 90 + 180 / 256).toFixed(2)}°
                  lat, {((cell[0] * 360) / 256 - 180 + 180 / 256).toFixed(2)}°
                  lon
                </div>
                <button
                  type="button"
                  aria-label="Next cell"
                  onClick={() => select((index + 1) % cells.length)}
                >
                  <ChevronRight />
                </button>
              </div>
              <p>
                Tap the map to select the nearest gold cell. Each spans about
                1.41°. The arrows browse by record count.
              </p>
              <p>
                {fmt(cells.reduce((n, r) => n + r[2], 0))} OBIS records across
                all highlighted cells. Reporting effort varies. A blank cell
                does not establish absence.
              </p>
              <small>
                GEBCO relief · OBIS global grid · Separate from the regional
                sample
              </small>
            </>
          ) : (
            <p>Loading worldwide observations…</p>
          )}
        </>
      )}
      <a href={url} target="_blank" rel="noreferrer">
        OBIS grid source <ArrowUpRight />
      </a>
    </section>
  );
}

function Regional({ data, item }: { data: Data; item: Specimen }) {
  const species = data.region.taxa.find((t) => t.id === item.id);
  if (!species) return <p>No matching taxon in this regional snapshot.</p>;
  const rows = data.region.rows.filter((r) => r.taxon === item.id);
  const depths = rows.filter(
    (r) => r.lo !== null && r.hi !== null && !r.flags.length,
  );
  const years = rows.flatMap((r) => (r.year === null ? [] : [r.year]));
  const first = Math.min(...years),
    last = Math.max(...years);
  return (
    <section className="ecoRegion">
      <h3>Gulf of Lion</h3>
      <div className="ecoNumbers">
        <div>
          <b>{fmt(rows.length)}</b>OBIS records
        </div>
        <div>
          <b>
            {years.length
              ? first === last
                ? first
                : `${first}–${last}`
              : "Unknown"}
          </b>
          Known years
        </div>
        <div>
          <b>
            {depths.length
              ? Math.min(...depths.map((r) => Number(r.lo))) +
                "–" +
                Math.max(...depths.map((r) => Number(r.hi))) +
                " m"
              : "Unknown"}
          </b>
          Recorded depths
        </div>
      </div>
      <p>
        {depths.length} of {rows.length} records have both depth bounds and no
        review flags. These sampled depths do not set the species’ limits.
      </p>
      <a href={`?explore=lion&snapshot=${data.revision}&taxon=${item.id}`}>
        Inspect regional records <ArrowUpRight />
      </a>
      <h3>Taxonomic history</h3>
      <p>
        <em>{species.name}</em> {species.authority}
        <br />
        {species.family} · {species.clade}
      </p>
      {!!species.aliases.length && (
        <p>Also recorded as {species.aliases.join(", ")}</p>
      )}
      <a
        href={`https://www.marinespecies.org/aphia.php?p=taxdetails&id=${item.id}`}
        target="_blank"
        rel="noreferrer"
      >
        WoRMS · AphiaID {item.id} <ArrowUpRight />
      </a>
      <small>{species.citation}</small>
    </section>
  );
}

export function Encyclopedia({
  initial,
  diary,
  synthetic,
  close,
}: {
  initial: string;
  diary: Diary;
  synthetic: boolean;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, pick] = useState(initial);
  const [marked, mark] = useState(false);
  const [foundOnly, filter] = useState(false);
  const [data, set] = useState<Data>();
  const [failed, fail] = useState(false);
  const [retry, again] = useState(0);
  const [photos, save] = useState<Photo[]>([]);
  const [error, warn] = useState(false);
  const [book] = useState(() =>
    diary.read().filter((c) => c.synthetic === synthetic),
  );
  const matches = (item: Specimen, c: Chapter) =>
    c.entries.some(
      (e) =>
        e.kind === "discovery" &&
        e.label ===
          (synthetic && item.kind === "coral"
            ? "Practice observation"
            : item.name),
    );
  const found = (item: Specimen) => book.some((c) => matches(item, c));
  const next = specimens.find((s) => !found(s));
  const item = specimens.find((s) => s.kind === kind);
  const visits = item ? book.filter((c) => matches(item, c)) : [];
  const shots = photos.filter(
    (p) => p.synthetic === synthetic && p.subject === item?.name,
  );
  const scientific = (s: Specimen) =>
    data?.region.taxa.find((t) => t.id === s.id)?.name;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    album()
      .then(save)
      .catch(() => warn(true));
  }, []);
  useEffect(() => {
    let active = true;
    if (synthetic) return;
    fail(false);
    openSite("lion")
      .then(({ meta, revision, region }) => {
        if (!region || meta.synthetic) throw Error();
        if (active)
          set({
            region,
            revision,
            world: meta.images.world,
            grids: meta.grids,
          });
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [synthetic, retry]);
  useEffect(() => {
    const el = dialog.current;
    if (el) {
      el.scrollTop = 0;
      el.querySelector("h2")?.focus({ preventScroll: true });
    }
  }, [kind]);
  function dive() {
    dialog.current?.close();
    document.querySelector<HTMLDialogElement>(".logBook[open]")?.close();
    if (location.hash !== "#reef") location.hash = "reef";
  }
  function turn(s?: Specimen) {
    pick(s?.kind ?? "all");
    mark(false);
  }
  return (
    <dialog
      className="eco"
      aria-label="Ocean encyclopedia"
      ref={dialog}
      onClose={close}
    >
      <header>
        {item ? (
          <button type="button" onClick={() => turn()}>
            <ChevronLeft />
            Collection
          </button>
        ) : (
          <span>SeaWatch · Field guide</span>
        )}
        <button
          type="button"
          aria-label="Close encyclopedia"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
      </header>
      {synthetic && (
        <p className="ecoWarn">
          Synthetic demo · Practice discoveries only. Reference illustrations
          are separate from demo records.
        </p>
      )}
      {failed && (
        <p className="ecoWarn" role="alert">
          Scientific snapshot unavailable.{" "}
          <button type="button" onClick={() => again(retry + 1)}>
            Retry
          </button>
        </p>
      )}
      {diary.warning && (
        <p className="ecoWarn" role="alert">
          {diary.warning}
        </p>
      )}
      {!item ? (
        <div className="ecoBody">
          <h2 tabIndex={-1}>Ocean encyclopedia</h2>
          <div className="ecoTabs">
            <span>
              {specimens.filter(found).length} of {specimens.length} discovered
            </span>
            <button
              type="button"
              aria-pressed={foundOnly}
              onClick={() => filter(!foundOnly)}
            >
              My discoveries
            </button>
          </div>
          <div className="ecoShelf">
            {specimens
              .filter((s) => !foundOnly || found(s))
              .map((s) => (
                <button
                  type="button"
                  key={s.id}
                  aria-description={found(s) ? "Discovered" : "To discover"}
                  onClick={() => turn(s)}
                >
                  <div className="ecoWater">
                    <Plate item={s} />
                    {found(s) && (
                      <span>
                        <Check />
                        Found
                      </span>
                    )}
                  </div>
                  <b>{s.name}</b>
                  <em>{scientific(s) ?? s.feature}</em>
                </button>
              ))}
            <div className="ecoHint">
              <div>
                <span className="ecoTag">
                  {next ? "Next discovery" : "Collection complete"}
                </span>
                <h3>{next?.name ?? "Seven species found"}</h3>
                <p>
                  {next?.clue ?? "Revisit any profile to read your dive notes."}{" "}
                  Discoveries come from your saved chapters.
                </p>
              </div>
              <button type="button" className="ecoFocus" onClick={dive}>
                Explore in 3D <ArrowUpRight />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="ecoBody">
            <div className="ecoIntro">
              <div className="ecoWater">
                <Plate item={item} focus={marked} />
                <small>Illustration · Not to scale</small>
              </div>
              <div>
                <span className="ecoTag">
                  Plate {String(specimens.indexOf(item) + 1).padStart(2, "0")} /
                  07 · {visits.length ? "Discovered" : "To discover"}
                </span>
                <h2 tabIndex={-1}>{item.name}</h2>
                <em>{scientific(item)}</em>
                <p>{item.shape}</p>
                <button
                  type="button"
                  className="ecoFocus"
                  aria-pressed={marked}
                  onClick={() => mark(!marked)}
                >
                  <Scan />
                  {marked
                    ? "Hide highlight"
                    : `Highlight ${item.feature.toLowerCase()}`}
                </button>
              </div>
            </div>
            <div className="ecoColumns">
              <section>
                <h3>Life underwater</h3>
                <p>{item.life}</p>
                <a href={item.url} target="_blank" rel="noreferrer">
                  {item.kind === "coral" ? "Feeding study" : "Species account"}{" "}
                  · {item.source} <ArrowUpRight />
                </a>
                {data && <Regional data={data} item={item} />}
              </section>
              <section>
                {data && (
                  <WorldCells
                    key={`${item.id}-${retry}`}
                    data={data}
                    id={item.id}
                  />
                )}
                <h3>My encounters</h3>
                {!visits.length && <p>{item.clue}</p>}
                {visits.map((c) => (
                  <details key={c.id}>
                    <summary>
                      {heading(c)} · {new Date(c.started).toLocaleDateString()}
                    </summary>
                    <p>{c.notes || "No notes for this dive."}</p>
                  </details>
                ))}
                {error && (
                  <p role="alert">Album unavailable in this browser.</p>
                )}
                {!!shots.length && (
                  <>
                    <p>
                      Photos from this guided view · The subject may be outside
                      the crop.
                    </p>
                    <div className="ecoPhotos">
                      {shots.map((p) => (
                        <figure key={p.id}>
                          <Print photo={p} />
                          <figcaption>
                            {p.caption || p.subject}
                            {p.preview ? " · Preview" : ""}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>
          <footer>
            <button
              type="button"
              onClick={() => turn(specimens[(specimens.indexOf(item) + 6) % 7])}
            >
              <ChevronLeft />
              Previous
            </button>
            <button
              type="button"
              onClick={() => turn(specimens[(specimens.indexOf(item) + 1) % 7])}
            >
              Next species
              <ChevronRight />
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}
