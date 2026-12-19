import { useEffect, useRef, useState } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";
import { habitatKey } from "../../../../packages/contracts/habitat";
import { payload } from "./load";

export function Retry({ action, name }: { action: () => void; name: string }) {
  return (
    <button className="retryAsset" type="button" onClick={action}>
      <RefreshCw aria-hidden="true" />
      Retry {name}
    </button>
  );
}

export function HabitatKey({ file }: { file: string }) {
  const [query, search] = useState("");
  const [original, showOriginal] = useState(false);
  const items = habitatKey(file, query);
  const [expanded, expand] = useState(false);
  const [attempt, retry] = useState(0);
  const [src, set] = useState<string | null>();
  const trigger = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const controller = new AbortController();
    let object: string | undefined;
    set(undefined);
    payload(file, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        object = URL.createObjectURL(new Blob([data], { type: "image/png" }));
        set(object);
      })
      .catch(() => {
        if (!controller.signal.aborted) set(null);
      });
    return () => {
      controller.abort();
      if (object) URL.revokeObjectURL(object);
    };
  }, [expanded, file, attempt]);
  return (
    <details
      className="habitatKey"
      onToggle={(event) => {
        expand(event.currentTarget.open);
        if (!event.currentTarget.open) {
          search("");
          showOriginal(false);
          set(undefined);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.open = false;
          trigger.current?.focus();
        }
      }}
    >
      <summary ref={trigger}>Predicted habitats · Key</summary>
      {expanded &&
        (src ? (
          <>
            {items && (
              <div className="keyTools">
                <button
                  type="button"
                  className="link"
                  onClick={() => showOriginal(!original)}
                >
                  {original ? "Search key" : "Original legend"}
                </button>
                {!original && <span role="status">{items.length} entries</span>}
              </div>
            )}
            {items && !original ? (
              <>
                <input
                  type="search"
                  aria-label="Search habitat key"
                  placeholder="Search habitats…"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {items.length ? (
                  // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard scrolling is required for the bounded legend
                  <ul key={query} tabIndex={0} aria-label="Matching habitats">
                    {items.map(({ label, top }) => (
                      <li key={top}>
                        <span
                          aria-hidden="true"
                          style={{
                            backgroundImage: `url(${src})`,
                            backgroundPosition: `-3px -${top}px`,
                          }}
                        />
                        {label}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>No entries match this search.</p>
                )}
              </>
            ) : (
              <div className="originalKey">
                <img
                  src={src}
                  onError={() => set(null)}
                  alt="MSFD benthic broad habitat types legend"
                />
              </div>
            )}
          </>
        ) : src === null ? (
          <div role="alert">
            <p>
              <TriangleAlert /> Legend unavailable. Avoid interpreting map
              colours until it loads.
            </p>
            <Retry
              name="legend"
              action={() => {
                trigger.current?.focus();
                retry((n) => n + 1);
              }}
            />
          </div>
        ) : (
          <p role="status">Checking legend…</p>
        ))}
    </details>
  );
}
