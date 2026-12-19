import { expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { frontierSea } from "../../apps/web/src/journey/frontierSea";
import { clearFloor, echo, fall, lander, signal } from "./abyssal";
import { Roam } from "./roam";

function dive() {
  const p = new Roam("kelp", 0);
  p.frontier = true;
  p.reset();
  return p;
}

it("crosses the open rib corridor, with manual takeover, Home and floor limits", () => {
  const p = dive();
  p.trace();
  p.step(1, []);
  expect(p.z).toBeLessThan(-3);
  p.turn(0.25, 0);
  expect(p.riding).toBe(false);
  p.trace();
  p.step(8, []);
  expect(p.z).toBe(-fall);
  p.start("w");
  p.step(4, []);
  expect(p.z).toBeLessThan(-29);
  p.trace();
  p.step(10, []);
  expect(p.z).toBe(-signal);
  p.reset();
  p.start("q");
  p.step(3, []);
  expect(p.y).toBe(0.7);
  expect(clearFloor(0, 1, lander)).toBe(false);
  expect(clearFloor(-2.7, 1, 7.8)).toBe(false);
  p.reset();
  expect([p.x, p.z, p.yaw, p.pitch]).toEqual([0, 0, 0, 0]);
});

it("only identifies the transmission when close, facing it, with the lamp off", () => {
  const room = frontierSea();
  for (const aspect of [16 / 9, 0.5]) {
    const camera = new PerspectiveCamera(55, aspect, 0.08, 65);
    const p = dive();
    const photo = (on = true) => room.render(p, 1, camera, on);
    expect(photo()).toBe("Vent garden");
    p.trace();
    p.step(8, []);
    expect(photo()).toBe("Whale fall");
    p.overlook();
    expect(photo()).toBe("Whale fall");
    p.trace();
    p.step(11, []);
    expect(photo()).toBe("Survey lander");
    expect(photo(false)).toBe(echo);
    p.turn(Math.PI, 0);
    expect(photo(false)).not.toBe(echo);
    p.reset();
    p.z = -46;
    expect(photo(false)).toBe("Survey lander");
  }
});
