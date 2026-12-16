import { it, expect } from "vitest";
import { habitatKey } from "./habitat";
import baseline from "../../docs/source-baseline.json";
it("preserves original legend positions when filtering and rejects changed keys", () => {
  const file = baseline.life.images.legend;
  expect(habitatKey(file)).toHaveLength(30);
  expect(
    habitatKey(file, "  sediment   UPPER lower ")?.map((r) => r.top),
  ).toEqual([403, 523]);
  expect(habitatKey(file, "abyssal")).toEqual([{ label: "Abyssal", top: 563 }]);
  expect(habitatKey("other.png")).toBeNull();
});
