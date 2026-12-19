import { expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { migrationSea } from "../../apps/web/src/journey/migrationSea";
import { callShape, passage, podStart } from "./migration";
import { Roam } from "./roam";

it("calls from the left before the whales are visible, then frames three distinct encounters", () => {
  const view = migrationSea(),
    pose = new Roam("kelp", 0);
  const camera = new PerspectiveCamera(55, 1.6, 0.08, 65);
  pose.offshore();
  expect(callShape(2).gain).toBeGreaterThan(0.1);
  expect(callShape(2).side).toBeLessThan(0);
  for (const aspect of [1.6, 0.5]) {
    camera.aspect = aspect;
    for (const t of [0, 2, 4.99]) {
      expect(passage(t)).toBe("Distant call");
      expect(view.render(pose, t, camera, true)).toBeUndefined();
    }
    for (const t of [13, 24, podStart]) {
      expect(view.render(pose, t, camera, true)).toBe(passage(t));
    }
    expect(view.render(pose, 43.2, camera, true)).toBe("Barrel roll");
    pose.turn(Math.PI, 0);
    expect(view.render(pose, podStart, camera, true)).toBeUndefined();
    pose.reset();
  }
});
it("moves relative to the pod and recentres without replaying the crossing", () => {
  const pose = new Roam("arctic", 1);
  pose.offshore(podStart);
  pose.start("w");
  pose.start("e");
  pose.step(0.65, []);
  expect(pose.y).toBeGreaterThan(1);
  expect(pose.z).toBeLessThan(-1);
  pose.reset();
  expect([pose.x, pose.y, pose.z, pose.migration]).toEqual([0, 0, 0, podStart]);
});
