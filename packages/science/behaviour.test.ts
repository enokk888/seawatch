import { it, expect } from "vitest";
import { AnimalResponse, observer, School, type Observer } from "./behaviour";
import { sites, Swim } from "./swim";

function view(
  key: "squid" | "wrasse" | "salema" | "hake",
  torch = false,
): Observer {
  const p = sites[key];
  return {
    eye: { ...p, z: p.z + 6 },
    forward: { x: 0, y: 0, z: -1 },
    torch,
    swim: true,
    inspecting: false,
  };
}
function run(
  animal: AnimalResponse,
  viewer: Observer,
  frames: number,
  rate = 60,
) {
  for (let i = 0; i < frames; i++) animal.step(viewer, 1 / rate);
}

it("lets a squid approach in darkness, jet away from a flash and settle under steady light", () => {
  const a = new AnimalResponse("squid");
  const v = view("squid");
  run(a, v, 300);
  expect(a.z).toBeGreaterThan(0.5);
  v.torch = true;
  run(a, v, 22);
  expect(a.z).toBeLessThan(-1);
  expect(a.x).toBeGreaterThan(1);
  const alarm = a.alarm;
  v.torch = false;
  run(a, v, 12);
  v.torch = true;
  run(a, v, 6);
  expect(a.alarm).toBeLessThan(alarm);
  run(a, v, 480);
  expect(a.alarm).toBeLessThan(0.01);
  expect(a.z).toBeGreaterThan(0);
});

it("distinguishes a beam pointed away from one aimed at the animal", () => {
  const v = view("hake");
  const a = new AnimalResponse("hake");
  a.step(v, 0.03);
  v.forward.z = 1;
  v.torch = true;
  run(a, v, 30);
  expect(a.alarm).toBe(0);
  v.forward.z = -1;
  run(a, v, 8);
  expect(a.alarm).toBeGreaterThan(0.5);
});

it("rewards stillness, with different curiosity and repeatable individual variation", () => {
  const wrasse = new AnimalResponse("wrasse"),
    other = new AnimalResponse("wrasse", 3578),
    hake = new AnimalResponse("hake");
  run(wrasse, view("wrasse", true), 360);
  run(other, view("wrasse", true), 360);
  run(hake, view("hake", true), 360);
  expect(wrasse.interest).toBeGreaterThan(hake.interest * 1.5);
  expect(other.x).not.toEqual(wrasse.x);
  const repeat = new AnimalResponse("wrasse", 3578);
  run(repeat, view("wrasse", true), 360);
  expect(other.x).toEqual(repeat.x);
});

it("responds to rapid closing without changing guide or discovery positions", () => {
  const v = view("salema");
  const a = new AnimalResponse("salema");
  const pose = new Swim("salema");
  for (let i = 0; i < 19; i++) {
    v.eye.z -= 0.07;
    a.step(v, 1 / 60);
  }
  expect(a.alarm).toBeGreaterThan(0.3);
  pose.guide = "salema";
  pose.step(1, true);
  expect(pose.encounter([{ kind: "salema" }])).toBe("salema");
  const before = { ...a };
  a.step(v, 0);
  expect({ ...a }).toEqual(before);
});

it("propagates a split to neighbours and lets the shoal regroup", () => {
  const school = new School(6);
  const v = view("salema");
  const p = { ...v.eye, z: v.eye.z - 2 },
    far = { ...p, z: p.z - 15 };
  function frame() {
    const shifts = Array.from({ length: 6 }, (_, i) =>
      school.offset(i, i === 2 || i === 3 ? p : far, v, 1 / 60),
    );
    school.commit();
    return shifts;
  }
  const start = frame();
  expect(start[1].wave).toBe(0);
  expect(start[2].x).toBeLessThan(0);
  expect(start[3].x).toBeGreaterThan(0);
  for (let i = 0; i < 70; i++) frame();
  expect(frame()[1].wave).toBeGreaterThan(0.45);
  v.eye.z += 15;
  for (let i = 0; i < 360; i++) frame();
  expect(frame()[2].wave).toBeLessThan(0.01);
});

it("keeps framing independent of phone camera distance and stabilises inspection", () => {
  const a = new AnimalResponse("wrasse");
  const v = view("wrasse", true);
  const dock = observer(v.eye, v.forward, true, false, false, "wrasse", 1);
  const mobile = observer(
    { ...v.eye, z: 24 },
    v.forward,
    true,
    false,
    false,
    "wrasse",
    1,
  );
  expect(dock).toEqual(mobile);
  run(a, dock, 240);
  expect(a.z).toBeGreaterThan(0.6);
  dock.inspecting = true;
  run(a, dock, 180);
  expect(Math.abs(a.z)).toBeLessThan(0.15);
});

it("a lamp flash scatters the lit lanes even from beyond the diver's reach", () => {
  const school = new School(2),
    v = view("salema");
  const front = sites.salema,
    behind = { ...v.eye, z: v.eye.z + 8 };
  school.offset(0, front, v, 0.02);
  school.offset(1, behind, v, 0.02);
  school.commit();
  v.torch = true;
  const lit = school.offset(0, front, v, 0.02);
  const shaded = school.offset(1, behind, v, 0.02);
  expect(lit.wave).toBeGreaterThan(0.1);
  expect(shaded.wave).toBe(0);
});

it("a smooth beam sweep triggers the same retreat at 30 and 90 frames per second", () => {
  function sweep(rate: number) {
    const v = view("squid", true);
    const a = new AnimalResponse("squid");
    for (let i = 0; i < rate / 2; i++) {
      const angle = Math.PI / 2 - (i / rate) * Math.PI;
      v.forward = { x: Math.sin(angle), y: 0, z: -Math.cos(angle) };
      a.step(v, 1 / rate);
    }
    return a.z;
  }
  expect(sweep(30)).toBeLessThan(-0.8);
  expect(Math.abs(sweep(30) - sweep(90))).toBeLessThan(0.45);
});
