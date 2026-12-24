import { MathUtils } from "three";

// A guide may complete many laps before the diver moves. Keep an unwrapped
// heading and latch the nearest exit once, including across the 2π seam.
export function orbitExit(angle: (t: number) => number, heading: number) {
  let departed: number | undefined;
  const tau = Math.PI * 2;
  return (t: number, travel: number) => {
    if (travel <= 0) departed = undefined;
    else departed ??= t;
    const start = departed ?? t;
    const u = MathUtils.smoothstep(
      Math.max(travel, (t - start) * 0.93),
      0,
      3.8,
    );
    const exit = heading + tau * Math.round((angle(start) - heading) / tau);
    return { u, exit, a: angle(t) };
  };
}
