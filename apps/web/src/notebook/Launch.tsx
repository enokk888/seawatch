import { lazy, Suspense, useCallback, useState } from "react";
import { NotebookPen } from "lucide-react";
import type { Entry } from "../../../../packages/contracts/notebook";
const Notebook = lazy(() =>
  import("./Notebook").then((m) => ({ default: m.Notebook })),
);
export function Launch({
  capture,
  label = "Notebook",
}: {
  label?: string;
  capture: () => Entry;
}) {
  const [item, select] = useState<Entry>();
  const close = useCallback(() => select(undefined), []);
  const [error, warn] = useState(false);
  return (
    <>
      <button
        type="button"
        className="launchNotes"
        aria-label={label}
        title="Research notebook"
        onClick={() => {
          try {
            select(capture());
            warn(false);
          } catch {
            warn(true);
          }
        }}
      >
        <NotebookPen />
        <span>{label}</span>
      </button>
      {error && (
        <span role="alert">Cannot capture this view. Check filter length.</span>
      )}
      {item && (
        <Suspense fallback={<span role="status">Opening…</span>}>
          <Notebook selection={item} close={close} />
        </Suspense>
      )}
    </>
  );
}
