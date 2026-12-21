/// <reference types="vite/client" />
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { type Cue, type WaterMix, surface } from "./ocean";
import worklet from "./ocean.worklet.ts?worker&url";

export class SoundTrack {
  // Read mutable swim and camera poses only while audio is running.
  read: () => Partial<WaterMix> = () => ({});
  node?: AudioWorkletNode;
  cue(name: Cue) {
    this.node?.port.postMessage(name);
  }
  update() {
    this.node?.port.postMessage({ ...surface, ...this.read() });
  }
}
export const SoundContext = createContext<SoundTrack>(new SoundTrack());
export function useMix(read: () => Partial<WaterMix>) {
  const track = useContext(SoundContext);
  useEffect(() => {
    track.read = read;
    return () => {
      track.read = () => ({});
    };
  }, [track, read]);
  return track;
}

export function Sound({ scene, quiet }: { scene: string; quiet: boolean }) {
  const track = useContext(SoundContext);
  const [status, set] = useState<"off" | "starting" | "on" | "failed">("off");
  const [volume, adjust] = useState(55);
  const current = useRef<{
    ctx: AudioContext;
    gain: GainNode;
    timer?: number;
  } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const active = status === "on" || status === "starting";
  function stop() {
    const session = current.current;
    if (!session) return;
    current.current = null;
    track.node = undefined;
    clearInterval(session.timer);
    const { ctx, gain } = session;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
    window.setTimeout(() => void ctx.close(), 60);
    set("off");
  }
  useEffect(() => {
    if (quiet) stop();
  }, [quiet]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [track]);
  useEffect(() => {
    panel.current?.hidePopover?.();
    if (scene === "life") track.read = () => ({});
    if (scene === "evidence" || scene === "unknown")
      track.read = () => ({ depth: 340, presence: 0.25 });
    track.update();
  }, [scene, track]);
  async function start() {
    set("starting");
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      const session = {
        ctx,
        gain: ctx.createGain(),
        timer: undefined as number | undefined,
      };
      current.current = session;
      session.gain.gain.value = volume / 100;
      const fail = () => {
        if (current.current === session) {
          stop();
          set("failed");
        }
      };
      session.timer = window.setTimeout(fail, 8000);
      await Promise.all([ctx.resume(), ctx.audioWorklet.addModule(worklet)]);
      if (current.current !== session) return;
      clearTimeout(session.timer);
      const node = new AudioWorkletNode(ctx, "seawatch", {
        numberOfInputs: 0,
        outputChannelCount: [2],
      });
      node.onprocessorerror = fail;
      track.node = node;
      node.connect(session.gain).connect(ctx.destination);
      track.update();
      session.timer = window.setInterval(() => track.update(), 50);
      set("on");
    } catch {
      if (ctx && current.current?.ctx !== ctx) return;
      stop();
      set("failed");
    }
  }
  return (
    <>
      <button
        type="button"
        className="soundButton"
        aria-label="Ocean sound"
        title="Ocean sound"
        popoverTarget="oceanMix"
        data-active={active}
      >
        {active ? <Volume2 /> : <VolumeX />}
      </button>
      <div popover="auto" id="oceanMix" ref={panel}>
        <strong>Ocean sound</strong>
        <p>
          Illustrative stereo soundscape. All calls and effects are synthesized.
        </p>
        <button type="button" onClick={active ? stop : start}>
          {active ? <VolumeX /> : <Volume2 />}
          {active
            ? status === "starting"
              ? "Cancel"
              : "Mute sound"
            : "Play sound"}
        </button>
        {status === "failed" && (
          <p role="alert">
            Sound unavailable. Try a current browser on HTTPS or localhost.
          </p>
        )}
        <label>
          Volume <span>{volume}%</span>
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            aria-label="Sound volume"
            aria-valuetext={`${volume} percent`}
            onChange={(e) => {
              const value = +e.target.value;
              adjust(value);
              const session = current.current;
              if (session)
                session.gain.gain.setTargetAtTime(
                  value / 100,
                  session.ctx.currentTime,
                  0.02,
                );
            }}
          />
        </label>
      </div>
    </>
  );
}
