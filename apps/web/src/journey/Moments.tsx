import { useRef } from "react";
import { Sparkles, Orbit, Waves, Shell, X, Play, Check } from "lucide-react";
import { moments, type Moment } from "../../../../packages/science/moments";
import "./moments.css";

export function Moments({
  active,
  seen,
  preview,
  paused,
}: {
  active?: Moment;
  seen: Moment[];
  preview: (kind?: Moment) => void;
  paused: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        className="momentsOpen"
        aria-label="Dive moments"
        aria-haspopup="dialog"
        title="Dive moments"
        data-current={!!active}
        onClick={() => ref.current?.showModal()}
      >
        <Sparkles />
        <span>Dive moments</span>
      </button>
      <span role="status" className="momentNow">
        {active && <>Imagined · {moments[active].name}</>}
      </span>
      <dialog ref={ref} className="momentsSheet" aria-label="Dive moments">
        <section className="momentsHeader">
          <h2>Dive moments</h2>
          <button
            aria-label="Close dive moments"
            type="button"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </section>
        <p>
          These imagined scenes can drift into view while you explore. They’re
          separate from survey records.
        </p>
        <small>
          {seen.length} of 3 appeared this dive ·{" "}
          {paused ? "Still previews" : "Preview any scene"}
        </small>
        {(["shadow", "bells", "bloom"] as const).map((kind) => {
          const Icon = { shadow: Waves, bells: Shell, bloom: Orbit }[kind];
          return (
            <button
              key={kind}
              className="momentRow"
              data-kind={kind}
              type="button"
              aria-label={`Preview ${moments[kind].name}`}
              aria-description={
                seen.includes(kind) ? "Appeared this dive" : undefined
              }
              onClick={() => {
                ref.current?.close();
                preview(kind);
              }}
            >
              <Icon />
              <span>
                <strong>
                  {moments[kind].name}{" "}
                  {seen.includes(kind) && <Check aria-label="Appeared" />}
                </strong>
                {moments[kind].description}
              </span>
              <Play />
            </button>
          );
        })}
        {active && (
          <button
            type="button"
            className="endMoment"
            onClick={() => {
              ref.current?.close();
              preview();
            }}
          >
            Clear scene
          </button>
        )}
      </dialog>
    </>
  );
}
