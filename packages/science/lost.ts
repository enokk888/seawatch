import type { Chapter } from "./diary";

export const lostRegion = "Lost expeditions · Fiction";
export const tapes = [
  {
    site: "Kestrel submarine",
    d: 11,
    log: "Kestrel’s voyage recorder",
    title: "Three knocks",
    by: "Pilot Lin · Day 01",
    notes: [294, 370, 440],
    text: "Three knocks on the hull. I shut down both engines. The knocks moved ahead of us, then stopped at the station door. We clipped our lines to the rail and went inside.",
  },
  {
    site: "Flooded laboratory",
    d: 34,
    log: "the laboratory tape",
    title: "An empty berth",
    by: "Dr Vale · Day 04",
    notes: [440, 370, 294],
    text: "The last crew made it up safely. I stayed to rewind the hydrophone. The calf at the glass is singing the knocks backwards. Something out past the listening array keeps answering.",
  },
  {
    site: "Listening array",
    d: 49,
    log: "the array’s last reel",
    title: "The way home",
    by: "Dr Vale · Day 05",
    notes: [220, 185, 147],
    text: "I’m on the last lift. We left the array pointing out to sea. Play the first three notes, then the calf’s reply. If the deep voice comes back, watch the blue water beyond the ring.",
  },
];
export const reunion = "The returning pod";
export function recordings(chapters: Chapter[], synthetic: boolean) {
  const names = new Set(
    chapters
      .filter((c) => c.synthetic === synthetic)
      .flatMap((c) =>
        c.entries
          .filter((e) => e.kind === "moment" && e.region === lostRegion)
          .map((e) => e.label),
      ),
  );
  return tapes.map((t) => names.has(t.log));
}
export function tapeAt(x: number, y: number, d: number) {
  return tapes.findIndex((t) => Math.hypot(x, y - 2.1, d - t.d) < 3.15);
}
export function passageClear(x: number, y: number, d: number) {
  // The central passage through the pressure hull and the laboratory.
  if (d >= 7 && d <= 19) return Math.hypot(x, y - 2.24) < 1.86;
  if (d >= 30 && d <= 42)
    return Math.abs(x) < (d < 31 || d > 41 ? 1.84 : 3.85) && y < 4.2;
  return true;
}
// Local, repeatable hydrophone drama. All tones are invented.
export const rate = 22050;
export function spool(i: number) {
  const notes = tapes[i].notes;
  const samples = new Float32Array(
    Math.ceil((notes.length * 0.79 + 1.6) * rate),
  );
  let noise = 0,
    seed = 384;
  for (let j = 0; j < samples.length; j++) {
    const t = j / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise = 0.86 * noise + 0.14 * (seed / 2147483648 - 1);
    let sample = noise * 0.075 + 0.018 * Math.sin(315 * t);
    for (const [k, hz] of notes.entries()) {
      const u = t - 0.28 - k * 0.79;
      if (u < 0 || u > 2) continue;
      const a =
        2 * Math.PI * hz * (u - 0.028 * u * u) + 0.54 * Math.sin(u * 19);
      sample +=
        Math.min(1, u * 45) *
        Math.exp(-u * (hz < 250 ? 2.3 : 3.7)) *
        (0.44 * Math.sin(a) + 0.11 * Math.sin(2 * a) + 0.14 * noise);
    }
    samples[j] = sample * Math.min(1, t * 20, (samples.length - j) / 1200);
  }
  return samples;
}

const sequence = tapes.flatMap((t) => t.notes);
export function reply(time: number) {
  const index = Math.floor(time / 0.79);
  const offset = time - index * 0.79;
  const hz = sequence[index];
  return {
    hz: hz ?? 147,
    side: Math.sin(time * 1.6) * 0.46,
    gain: hz ? 0.146 * Math.min(1, offset * 32) * Math.exp(-5 * offset) : 0,
  };
}
