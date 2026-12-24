import { BookOpen, Microscope, Scan, Waves } from "lucide-react";
import { useState } from "react";
import "./firstDive.css";

export type Step = "look" | "science" | "journal" | "done";

export function FirstDive({
  step,
  ready,
  still,
  depth,
  date,
  synthetic,
  inspect,
  read,
  log,
  warning,
}: {
  step: Step;
  ready: boolean;
  still: boolean;
  depth: number | null;
  date: string | null;
  synthetic: boolean;
  inspect: () => void;
  read: () => void;
  log: () => boolean;
  warning: string;
}) {
  const [missing, report] = useState(false);
  function leave() {
    location.replace("#reef");
  }
  const { number, title, copy, action, Icon, run } = {
    look: {
      number: 1,
      title: "Meet the coral",
      copy: "Trace a branch from its base to the tip. Can you spot the tiny coral cups?",
      action: ready ? "Look closer" : "Entering the water…",
      Icon: Scan,
      run: inspect,
    },
    science: {
      number: 2,
      title: "What’s real?",
      copy: synthetic ? (
        "This practice dive uses synthetic observations. Check how the evidence is labelled."
      ) : (
        <>
          Researchers recorded <em>Madrepora oculata</em> here
          {date && <> on {date}</>}. See which details come from the survey and
          which are illustrated.
        </>
      ),
      action: "Read survey evidence",
      Icon: Microscope,
      run: read,
    },
    journal: {
      number: 3,
      title: "A page of your own",
      copy: "Open your chapter to revisit the coral and its evidence. Add a note if you like, then choose “Finish first dive”.",
      action: "Open dive journal",
      Icon: BookOpen,
      run: () => report(!log()),
    },
    done: {
      number: 3,
      title: "Dive complete",
      copy: warning || (
        <>
          Your chapter is saved in this browser. Open the{" "}
          <BookOpen aria-hidden="true" /> expedition journal at the top to find
          it again.
        </>
      ),
      action: "Keep exploring",
      Icon: Waves,
      run: leave,
    },
  }[step];
  return (
    <>
      <div className="reefShade" />
      <section className="firstDive" data-step={step} aria-live="polite">
        <div className="firstMeter">
          First dive · 0{number} / 03{" "}
          <span aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <b key={n} data-lit={n <= number} />
            ))}
          </span>
        </div>
        <h1 tabIndex={-1}>{title}</h1>
        <div className="firstSite">
          {synthetic ? "Synthetic practice" : "Lacaze-Duthiers Canyon"}
          {depth !== null && <> · {depth} m</>} ·{" "}
          {still ? "Still illustration" : "Illustration"}
        </div>
        <p>
          {missing
            ? "This chapter is unavailable. Exit the guide, visit the globe and return for a new dive."
            : copy}
        </p>
        <div className="firstActions">
          {!missing && (
            <button
              type="button"
              className="mint"
              disabled={step === "look" && !ready}
              aria-haspopup={
                step === "science" || step === "journal" ? "dialog" : undefined
              }
              onClick={run}
            >
              <Icon />
              {action}
            </button>
          )}
          {step === "done" ? (
            <a href="#world">Explore the globe</a>
          ) : (
            <button type="button" onClick={leave}>
              Exit guide
            </button>
          )}
        </div>
      </section>
    </>
  );
}
