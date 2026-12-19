import { expect, it } from "vitest";
import { PerspectiveCamera } from "three";
import { midnightSea } from "../../apps/web/src/journey/midnightSea";
import { descent, midnightStage, shadow } from "./midnight";
import { Roam } from "./roam";

it("keeps the rumble centred on the shadow and leaves a living bloom after the pass", () => {
  for (const stage of descent) {
    expect(midnightStage(stage.at)).toBe(stage);
    expect(midnightStage(stage.centre)).toBe(stage);
  }
  expect(shadow(20)).toBeLessThan(0.001);
  expect(shadow(51)).toBe(1);
  expect(shadow(60)).toBeLessThan(0.01);
  expect(midnightStage(300).name).toBe("Afterglow");
});
it("frames each midnight subject on phone and desktop and omits subjects behind the diver", () => {
  const view = midnightSea(),
    pose = new Roam("lagoon", 0);
  pose.midnight = true;
  pose.offshore();
  const camera = new PerspectiveCamera(55, 1, 0.08, 65);
  for (const aspect of [16 / 9, 0.5]) {
    camera.aspect = aspect;
    for (const t of [-1, 0, 3])
      expect(view.render(pose, t, camera, true)).toBeUndefined();
    for (const [i, name] of [
      "Anglerfish",
      "Comb jelly",
      "Vampire squid",
      "Giant siphonophore",
      "Unidentified silhouette",
      "Comb jelly",
    ].entries()) {
      const t = descent[i + 2].centre;
      expect(view.render(pose, t, camera, true)).toBe(name);
      pose.turn(Math.PI, 0);
      expect(view.render(pose, t, camera, false)).toBeUndefined();
      pose.reset();
      expect(view.render(pose, t, camera, false)).toBe(name);
    }
  }
});
