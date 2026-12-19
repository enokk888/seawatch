import { useRef } from "react";
import { ChevronRight, Compass, X } from "lucide-react";
import type { Row } from "../../../packages/contracts";

export function MapGuide({
  rows,
  inspect,
  compare,
  frontier,
  synthetic,
}: {
  rows: Row[];
  inspect: (index: number) => void;
  compare: () => void;
  frontier: () => void;
  synthetic: boolean;
}) {
  const guide = useRef<HTMLDialogElement>(null);
  const detected = rows.findIndex((row) => row.status === "positive");
  function follow(action: () => void) {
    guide.current?.close();
    action();
  }
  return (
    <>
      <button
        className="startGuide"
        type="button"
        aria-haspopup="dialog"
        onClick={() => guide.current?.showModal()}
      >
        <Compass /> Start here <ChevronRight />
      </button>
      <dialog className="mapGuide" ref={guide} aria-labelledby="guide-title">
        <div className="spread">
          <span className="eyebrow">Gulf of Lion · Mediterranean</span>
          <button
            type="button"
            aria-label="Close guide"
            onClick={() => guide.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2 id="guide-title">Reading the canyon map</h2>
        {synthetic && (
          <b className="warning">Synthetic demo · practice observations</b>
        )}
        <p>
          These surveys looked for two cold-water corals in Lacaze-Duthiers
          Canyon. Select a symbol to see what the crew reported. Zoom in to
          separate nearby records.
        </p>
        <ul>
          <li>
            <i className="positive" />
            Circle · At least one target coral was seen.
          </li>
          <li>
            <i className="absence" />
            Square · Neither was reported at this sampled point.
          </li>
          <li>
            <i className="review" />
            Triangle · The record needs review.
          </li>
        </ul>
        <p>
          Relief shows seafloor depth in blue. Origins shows how the seabed was
          mapped. Coverage shows where surveys recorded evidence. An empty
          square could still contain coral.
        </p>
        <h3>Try a question</h3>
        {detected >= 0 ? (
          <button type="button" onClick={() => follow(() => inspect(detected))}>
            Where did the survey team spot coral?
            <ChevronRight />
          </button>
        ) : (
          <p>
            No coral detections match this view. Check the survey filters and
            observation layers.
          </p>
        )}
        <button type="button" onClick={() => follow(compare)}>
          Where do we have survey records?
          <ChevronRight />
        </button>
        <button type="button" onClick={() => follow(frontier)}>
          Which sites could we revisit?
          <ChevronRight />
        </button>
        <a href="?explore=lion&layer=Habitat">
          What habitats does the model predict?
          <ChevronRight />
        </a>
        <p>
          Use Observations to find an original survey row. In Frontier Finder,
          save a question to your Notebook on this device.
        </p>
      </dialog>
    </>
  );
}
