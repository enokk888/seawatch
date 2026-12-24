import { expect, it } from "vitest";
import { Drift, moments, type Moment } from "./moments";

function sequence(seed: number, dark = false, meadow = false) {
  const drift = new Drift(seed);
  const events = [];
  let last = -1;
  for (let tick = 0; tick < 6000; tick++) {
    const event = drift.step(0.1, dark, meadow);
    if (event?.progress === 0) {
      events.push({
        tick,
        kind: event.kind,
        gap: last < 0 ? null : tick - last,
      });
    }
    if (event) last = tick;
  }
  return events;
}
it("varies by dive seed with quiet intervals and no back-to-back repeats", () => {
  const events = sequence(45874);
  expect(events).toEqual(sequence(45874));
  expect(events).not.toEqual(sequence(47863));
  expect(events.length).toBeGreaterThan(5);
  expect(events[0].tick).toBeGreaterThanOrEqual(89);
  expect(events[0].tick).toBeLessThan(211);
  for (let i = 1; i < events.length; i++) {
    expect(events[i].kind).not.toBe(events[i - 1].kind);
    expect(events[i].gap).toBeGreaterThanOrEqual(320);
  }
  expect(new Set(events.map((e) => e.kind)).size).toBe(3);
});
it("changes the opportunities with light and habitat", () => {
  const day = sequence(794);
  const night = sequence(794, true);
  expect(night[0].tick).toBeLessThan(day[0].tick);
  expect(sequence(794, false, true)).not.toEqual(day);
});
it("stops time when paused and fades out each preview without taking a discovery", () => {
  const a = new Drift(982),
    control = new Drift(982);
  for (const kind of Object.keys(moments) as Moment[]) {
    a.preview(kind, true);
    expect(a.step(0, true, false)).toMatchObject({
      progress: 0.5,
      preview: true,
      kind,
    });
    expect(a.step(moments[kind].seconds / 2, false, false)).toBeUndefined();
    a.preview(kind, false);
    expect(a.step(1, false, false)?.progress).toBeCloseTo(
      1 / moments[kind].seconds,
    );
    a.clear();
  }
  for (let i = 0; i < 240; i++)
    expect(a.step(0.1, false, false)).toEqual(control.step(0.1, false, false));
});
