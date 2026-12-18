import { expect, it } from "vitest";
import { crop, original, pan } from "./framing";

it("keeps the original resolution and centres a portrait cut", () => {
  expect(crop(1600, 900, original)).toEqual({
    width: 1600,
    height: 900,
    x: 0,
    y: 0,
  });
  expect(crop(1600, 900, { ...original, ratio: 0.8 })).toEqual({
    width: 720,
    height: 900,
    x: 440,
    y: 0,
  });
});

it("moves with the drag and stops at the last whole pixel", () => {
  const frame = { ...original, zoom: 2 };
  expect(pan(800, 600, frame, 0.25, -0.25)).toEqual({
    ...frame,
    x: 0.25,
    y: 0.75,
  });
  expect(crop(801, 601, pan(801, 601, frame, -9, -9))).toEqual({
    x: 400,
    y: 300,
    width: 401,
    height: 301,
  });
  expect(pan(800, 600, original, 1, 1)).toEqual(original);
});
