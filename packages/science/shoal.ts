// An illustrated formation. Each row follows the same looping path with a
// phase lag. The lead pair and stragglers bank before the rest of the school.
export function shoal(t: number, index: number) {
  const row = Math.floor(index / 6),
    lane = index % 6;
  const phase =
    t * 0.29 - row * 0.19 - lane * 0.052 + 0.065 * Math.sin(index * 37);
  const x = 8.6 * Math.sin(phase) + 0.39 * Math.sin(2 * t + index);
  const y =
    3.45 +
    lane * 0.43 +
    Math.sin(phase * 3 + lane * 0.28) * 0.55 +
    0.28 * Math.sin(index * 8 + t * 0.85);
  const z =
    -6.3 + 2.8 * Math.cos(phase) - row * 0.59 + 0.64 * Math.cos(index * 8.7);
  return {
    x,
    y,
    z,
    heading: Math.atan2(-2.8 * Math.sin(phase), -8.6 * Math.cos(phase)),
  };
}
