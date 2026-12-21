import { ease } from "./orbit";
import { wrap } from "./world";

// Each shot has its own local clock. The cuts cross regions, not a measured track.
export const shots = [
  { name: "Orbit", title: "One ocean", place: "Earth", route: "#world" },
  {
    name: "Reef",
    title: "Wings in the shallows",
    place: "Maldives",
    route: "#lagoon",
  },
  {
    name: "Descent",
    title: "Leaving the light",
    place: "Gulf of Lion",
    route: "#depth",
  },
  {
    name: "Coral",
    title: "A garden in the dark",
    place: "Lacaze-Duthiers Canyon",
    route: "#deep",
  },
  {
    name: "Vents",
    title: "Stone from smoke",
    place: "East Pacific Rise",
    route: "#vents",
  },
  {
    name: "Abyss",
    title: "Lights in the abyss",
    place: "North Pacific",
    route: "#abyss",
  },
] as const;
export const duration = 60;
export const span = duration / shots.length;
export function frameAt(time: number) {
  const elapsed = Math.max(0, Math.min(duration, time));
  const index = Math.min(shots.length - 1, Math.floor(elapsed / span));
  const local = elapsed - index * span;
  return {
    index,
    local,
    shot: shots[index],
    progress: local / span,
    fade: Math.min(
      index === 0 ? 1 : ease(local / 0.85),
      index === shots.length - 1 ? 1 : ease((span - local) / 0.85),
    ),
  };
}
export function approach(t: number, site: { lat: number; lon: number }) {
  const swing = ease(t * 1.35);
  return {
    lat: 28 + (site.lat - 28) * swing,
    lon: wrap(-32 + wrap(site.lon + 32) * swing),
    zoom: 1.75 * ease((t - 0.43) / 0.57),
  };
}
