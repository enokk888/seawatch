// Story timing in seconds, unrelated to measured depth or species records.
export const descent = [
  {
    at: -1,
    centre: -1,
    name: "Midnight zone",
    hint: "One minute beyond the last sunlight. Listen for a low rumble.",
  },
  {
    at: 0,
    centre: 0,
    name: "Last light",
    hint: "Watch the blue fade. A single light is moving.",
  },
  {
    at: 5,
    centre: 10,
    name: "Anglerfish",
    hint: "Follow the lure back to its owner.",
  },
  {
    at: 15,
    centre: 20,
    name: "Comb jelly",
    hint: "Turn off your lamp to see the ribbons of colour.",
  },
  {
    at: 25,
    centre: 30,
    name: "Vampire squid",
    hint: "Watch the web between its arms unfurl.",
  },
  {
    at: 35,
    centre: 40,
    name: "Giant siphonophore",
    hint: "Trace the pulse along the drifting colony.",
  },
  {
    at: 45,
    centre: 51,
    name: "Something stirs",
    hint: "Look up. Something is blocking the glow.",
  },
  {
    at: 58,
    centre: 60,
    name: "Afterglow",
    hint: "Stay among the jellies or replay the descent.",
  },
];
export function midnightStage(t: number) {
  return descent.reduce((current, s) => (t >= s.at ? s : current));
}
export function shadow(t: number) {
  return Math.exp(-(((t - 51) / 3.7) ** 2));
}
