import { expect, it } from "vitest";
import { append } from "./diary";

it("keeps each stop in place when illuminated and distinguishes previews", () => {
  const a = append([], { kind: "place", depth: 150, label: "Unlit stop" });
  const b = append(a, { kind: "place", depth: 300, label: "Unlit stop" });
  const c = append(b, { kind: "place", depth: 150, label: "White branches" });
  expect(c.map((e) => e.label)).toEqual(["White branches", "Unlit stop"]);
  expect(append(c, a[0])).toBe(c);
  const d = append(c, { kind: "moment", label: "Blue tide" });
  expect(append(d, d[2])).toBe(d);
  expect(append(d, { kind: "preview", label: "Blue tide" })).toHaveLength(4);
});
