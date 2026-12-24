// Camera time advances only while the scene is visible and playing.
export function glide(
  previous: number,
  dt: number,
  span: number,
  watching: boolean,
  paused: boolean,
  newStop: boolean,
) {
  if (paused) return newStop || !watching ? 1 : previous;
  return Math.min(1, previous + dt / ((watching ? 3.6 : 1.55) + 0.42 * span));
}
export function cameraDistance(
  aspect: number,
  reef: boolean,
  zoom: number,
  film: number,
  time: number,
) {
  const portrait = aspect < 1;
  const wide =
    portrait && reef
      ? Math.min(11.9, Math.max(8.68, 5.22 / aspect))
      : portrait
        ? 8.68
        : 6.42;
  const push = portrait && reef ? 0.017 : 0.105;
  return (wide * (1 - film * (push + 0.045 * Math.sin(time * 0.44)))) / zoom;
}
