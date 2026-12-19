import { it, expect } from "vitest";
import { PerspectiveCamera } from "three";
import { lostSea } from "../../apps/web/src/journey/lostSea";
import { Roam } from "./roam";
import {
  lostRegion,
  recordings,
  reply,
  reunion,
  spool,
  tapeAt,
  tapes,
  passageClear,
} from "./lost";
import type { Chapter } from "./diary";

it("keeps story tapes isolated from research entries and synthetic chapters", () => {
  const chapter: Chapter = {
    id: "one",
    title: "",
    started: 0,
    revision: "one",
    synthetic: false,
    notes: "",
    entries: [
      { kind: "moment", label: tapes[2].log, region: lostRegion },
      { kind: "moment", label: tapes[0].log, region: "Other" },
    ],
  };
  expect(recordings([chapter], false)).toEqual([false, false, true]);
  expect(recordings([chapter], true)).toEqual([false, false, false]);
  expect(recordings([], false)).toEqual([false, false, false]);
});
it("plays distinct bounded reels and relays the same nine pitches", () => {
  const tracks = tapes.map((_, i) => spool(i));
  for (const [i, samples] of tracks.entries()) {
    const peak = samples.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    expect(peak).toBeGreaterThan(0.2);
    expect(peak).toBeLessThan(1);
    expect(samples[8000]).not.toBe(tracks[(i + 1) % 3][8000]);
  }
  for (const [i, hz] of tapes.flatMap((t) => t.notes).entries())
    expect(reply(0.79 * i + 0.1).hz).toBe(hz);
  expect(reply(9).gain).toBe(0);
});
it("approaches in any order, respects submerged walls and frames the family after the reply", () => {
  const sea = lostSea();
  for (const aspect of [16 / 9, 0.5]) {
    const camera = new PerspectiveCamera(55, aspect, 0.08, 65);
    const p = new Roam("kelp", 1);
    p.frontier = p.lost = true;
    p.reset();
    const frame = () => sea.render(p, 1, camera, true);
    expect(tapeAt(p.x, p.y, -p.z)).toBe(-1);
    expect(frame()).toBe(tapes[0].site);
    for (const i of [1, 0, 2]) {
      p.guideTo(i);
      p.step(16, []);
      expect(tapeAt(p.x, p.y, -p.z)).toBe(i);
      expect(frame()).toBe(tapes[i].site);
    }
    p.answered = true;
    expect(frame()).toBe(reunion);
    p.turn(Math.PI, 0);
    expect(frame()).not.toBe(reunion);
    p.reset();
    p.guideTo(1);
    p.step(1, []);
    p.start("a");
    expect(p.riding).toBe(false);
  }
  expect(passageClear(3, 2, 12)).toBe(false);
  expect(passageClear(0, 2, 12)).toBe(true);
  expect(passageClear(1, 6, 36)).toBe(false);
});
