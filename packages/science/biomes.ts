import { ease, type Camera } from "./orbit";
import { wrap } from "./world";

// Regional waypoints for the globe, not specimen locations or surveyed dive sites.
export const biomes = [
  {
    id: "lagoon",
    name: "Coral gardens",
    region: "Maldives",
    lon: 73.14,
    lat: 5.17,
    accent: "#ffab85",
    mix: 9,
    source: "Manta Trust",
    url: "https://www.mantatrust.org/6000th-reef-manta-ray",
    stops: [
      [
        "Manta crossing",
        "Watch the fins bend in a travelling wave. Reef mantas follow patches of drifting plankton around the atolls.",
      ],
      [
        "Table garden",
        "Glide over the layered coral plates and look for the small fish sheltering beneath their edges.",
      ],
      [
        "Channel of gold",
        "Follow the shoal into the blue water where the garden opens out. Turn off your light to see the silhouettes.",
      ],
    ],
  },
  {
    id: "kelp",
    name: "Giant kelp forest",
    region: "Monterey Bay",
    lon: -121.91,
    lat: 36.64,
    accent: "#dfee8c",
    mix: 21,
    source: "Monterey Bay Aquarium",
    url: "https://www.montereybayaquarium.org/animals-the-ocean/ecosystems/kelp-forest",
    stops: [
      [
        "Forest passage",
        "Look between the olive fronds for a sea lion gliding through the forest.",
      ],
      [
        "Sunlit canopy",
        "Look up along the flexible stipes. Gas-filled floats help carry the blades toward the sun.",
      ],
      [
        "Holdfast reef",
        "Follow the kelp down to the rock. A branching holdfast anchors each giant to the seabed.",
      ],
    ],
  },
  {
    id: "arctic",
    name: "Under the ice",
    region: "Baffin Bay",
    lon: -65,
    lat: 73,
    accent: "#b0e9ff",
    mix: 40,
    source: "NOAA Fisheries",
    url: "https://www.fisheries.noaa.gov/species/beluga-whale",
    stops: [
      [
        "White passage",
        "Follow a beluga beneath the fractured ice. Its smooth back has no tall dorsal fin.",
      ],
      [
        "Frozen cathedral",
        "Look up into the blue fissures. The glowing ribbons mark gaps in the ice overhead.",
      ],
      [
        "Breathing room",
        "Watch the pair travel through a shaft of light. Like other whales, belugas need access to air.",
      ],
    ],
  },
  {
    id: "vents",
    name: "Hydrothermal vents",
    region: "East Pacific Rise",
    lon: -104.29,
    lat: 9.83,
    accent: "#ff9768",
    mix: 510,
    source: "NOAA Ocean Service",
    url: "https://oceanservice.noaa.gov/facts/vents.html",
    stops: [
      [
        "Black smokers",
        "Look up the chimneys. Hot fluid mixes with cold seawater, forming a dark plume of tiny mineral particles.",
      ],
      [
        "Crimson garden",
        "Sweep the lamp over the pale tubes and look for red plumes among the rocks.",
      ],
      [
        "Mineral towers",
        "Look around the chimneys. Mineral deposits build up around openings as hot fluids escape.",
      ],
    ],
  },
  {
    id: "abyss",
    name: "Abyssal plain",
    region: "North Pacific",
    lon: -141,
    lat: 13,
    accent: "#acacff",
    mix: 820,
    source: "NOAA Ocean Exploration",
    url: "https://oceanexplorer.noaa.gov/ocean-fact/what-are-abyssal-plains/",
    stops: [
      [
        "Lantern drift",
        "Turn off the light. Watch the pulses move along these imagined deep-sea drifters.",
      ],
      [
        "Marine snow",
        "Tilt the view up from the quiet sediment to see the particles sinking out of darkness.",
      ],
      [
        "Midnight bloom",
        "Look for a second ring of blue light beyond the first. The glow is an artistic interpretation of life in the dark.",
      ],
    ],
  },
] as const;
export type Biome = (typeof biomes)[number];
export function crossing(
  start: Camera,
  site: { lat: number; lon: number },
  fraction: number,
): Camera {
  const t = ease(fraction);
  return {
    lon: wrap(start.lon + wrap(site.lon - start.lon) * t),
    lat: start.lat + (site.lat - start.lat) * t,
    zoom:
      start.zoom * (1 - ease(fraction * 3)) +
      0.44 * ease((fraction - 0.54) / 0.46),
  };
}
