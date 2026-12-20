import { SavedNote } from "./Science";
import { storyNote } from "../../../../packages/science/evidence";
import { useEffect, useRef, useState } from "react";
import { Radio, Play, Square, X, Check } from "lucide-react";
import {
  tapes,
  rate,
  spool,
  reunion,
  lostRegion,
} from "../../../../packages/science/lost";
import type { Roam } from "../../../../packages/science/roam";
import type { Diary } from "./diary";
import "./lost.css";

function Reel({ index }: { index: number }) {
  const [samples] = useState(() => spool(index));
  const [peaks] = useState(() =>
    Array.from({ length: 100 }, (_, j) => {
      const at = Math.floor((samples.length * j) / 100);
      let peak = 0;
      for (let i = at; i < ((j + 1) * samples.length) / 100; i += 5)
        peak = Math.max(peak, Math.abs(samples[i]));
      return { at, h: Math.min(23, 2 + peak * 42) };
    }),
  );
  const [progress, set] = useState(0);
  const [failed, fail] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  function stop() {
    const audio = ctx.current;
    ctx.current = null;
    if (audio) void audio.close();
    set(0);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, []);
  async function play() {
    if (ctx.current) {
      stop();
      return;
    }
    try {
      const audio = new AudioContext();
      ctx.current = audio;
      await audio.resume();
      if (ctx.current !== audio) return;
      const data = audio.createBuffer(1, samples.length, rate);
      data.getChannelData(0).set(samples);
      const node = audio.createBufferSource();
      node.buffer = data;
      node.connect(audio.destination);
      node.onended = () => {
        if (ctx.current === audio) stop();
      };
      const start = audio.currentTime;
      node.start();
      function tick() {
        if (ctx.current !== audio) return;
        set(Math.min(1, 0.001 + (audio.currentTime - start) / data.duration));
        requestAnimationFrame(tick);
      }
      tick();
    } catch {
      stop();
      fail(true);
    }
  }
  return (
    <>
      <div className="radioWave">
        <button
          type="button"
          onClick={play}
          aria-label={progress ? "Stop recording" : "Play recording"}
        >
          {progress ? <Square /> : <Play />}
        </button>
        <svg viewBox="0 0 300 48" role="img" aria-label="Audio waveform">
          {peaks.map(({ at, h }, j) => {
            return (
              <rect
                key={at}
                x={j * 3}
                y={24 - h}
                width="2"
                height={h * 2}
                fill={j < progress * 100 ? "#fff1a8" : "#55dace"}
              />
            );
          })}
        </svg>
        <span>{Math.ceil(samples.length / rate)}s</span>
      </div>
      {failed && (
        <p role="status">Audio unavailable. The crew note is still readable.</p>
      )}
    </>
  );
}

export function Lost({
  pose,
  diary,
  title,
  paused,
  resume,
}: {
  pose: Roam;
  diary: Diary;
  title: string;
  paused: boolean;
  resume: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [found, update] = useState(() => diary.recovered());
  const [selected, select] = useState(-1);
  const [open, show] = useState(false);
  const count = found.filter(Boolean).length;
  const here = title === reunion ? 2 : tapes.findIndex((t) => t.site === title);
  const next = found.findIndex((v) => !v);
  const moving = title === "Following signal";
  const tape = tapes[selected];
  function close() {
    modal.current?.close();
  }
  function guide(i: number) {
    close();
    pose.guideTo(i);
    if (paused) resume();
  }
  function recover() {
    const list = diary.recovered();
    if (here >= 0 && !list[here]) {
      diary.record({
        kind: "moment",
        evidence: storyNote(tapes[here].title, "lost"),
        label: tapes[here].log,
        region: lostRegion,
      });
      list[here] = diary.recovered()[here];
    }
    update(list);
    select(here >= 0 ? here : Math.max(0, list.findIndex(Boolean)));
    show(true);
    modal.current?.showModal();
  }
  return (
    <>
      <div className="swimInfo migrationInfo">
        <div aria-live="polite">
          <small>Fiction · {count} / 3 recordings</small>
          <strong>{title}</strong>
          <div>
            {moving
              ? "Steer to take control"
              : title === reunion
                ? "The calf found its family. Watch them cross."
                : here < 0
                  ? "Swim through the hatch or choose a signal."
                  : !found[here]
                    ? "A recorder is still blinking."
                    : count === 3
                      ? "Open Signals to piece the calls together."
                      : "Another signal is waiting."}
          </div>
        </div>
        <div className="swimActions">
          <button
            type="button"
            onClick={() => {
              update(diary.recovered());
              select(Math.max(0, here));
              show(true);
              modal.current?.showModal();
            }}
          >
            <Radio />
            Signals
          </button>
          <button
            type="button"
            className="mint"
            onClick={() => {
              if (moving) pose.stop();
              else if (title === reunion) pose.reset();
              else if (here >= 0 && (!found[here] || next < 0)) recover();
              else guide(next < 0 ? 2 : next);
            }}
          >
            {moving
              ? "Take control"
              : title === reunion
                ? "Back to wreck"
                : here >= 0 && !found[here]
                  ? "Recover tape"
                  : next === 0
                    ? "Enter submarine"
                    : next === 1
                      ? "Find station"
                      : next === 2 || here < 0
                        ? "Find array"
                        : "Open archive"}
          </button>
        </div>
      </div>
      <dialog
        ref={modal}
        className="receiver"
        aria-label="Signal archive"
        onClose={() => show(false)}
      >
        <div className="radioTitle">
          <span>Lost expeditions · Fiction</span>
          <button type="button" aria-label="Close archive" onClick={close}>
            <X />
          </button>
        </div>
        <h2>Signal archive</h2>
        <div className="reels">
          {tapes.map((t, i) => (
            <button
              type="button"
              key={t.site}
              aria-pressed={i === selected}
              onClick={() => select(i)}
            >
              <span>0{i + 1}</span> {t.site}{" "}
              {found[i] ? <Check aria-label="Recovered" /> : <Radio />}
            </button>
          ))}
        </div>
        {tape && (
          <section>
            {found[selected] ? (
              <>
                <small>{tape.by} · Synthesized audio</small>
                <h3>{tape.title}</h3>
                {open && <Reel key={selected} index={selected} />}
                <p>{tape.text}</p>
                <SavedNote
                  showTitle={false}
                  note={storyNote(tape.title, "lost")}
                />
              </>
            ) : (
              <p>
                {selected === 0
                  ? "An open hatch leads into the abandoned hull."
                  : selected === 1
                    ? "A laboratory beacon is flashing inside the flooded station."
                    : "An old receiver is listening beyond the station."}
              </p>
            )}
            {diary.warning && <p role="status">{diary.warning}</p>}
            {count === 3 && (
              <p className="solution">
                Three voices, one family. Relay the calls at the array. Enable
                ocean sound to hear the reply.
              </p>
            )}
            <div className="radioActions">
              {selected !== here && (
                <button type="button" onClick={() => guide(selected)}>
                  Go to signal
                </button>
              )}
              {selected === here && !found[selected] && (
                <button type="button" className="mint" onClick={recover}>
                  Recover here
                </button>
              )}
              {count === 3 ? (
                <button
                  type="button"
                  className="mint"
                  onClick={() => {
                    pose.answered = true;
                    guide(2);
                  }}
                >
                  Send reply
                </button>
              ) : (
                found[selected] && (
                  <button
                    type="button"
                    className="mint"
                    onClick={() => guide(next)}
                  >
                    Next signal
                  </button>
                )
              )}
            </div>
          </section>
        )}
      </dialog>
    </>
  );
}
