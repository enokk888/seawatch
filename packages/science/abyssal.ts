// Local coordinates for an illustrated excursion. Distance increases along -Z.
export const chimneys = [
  [-2.7, 7.8, 4.4, 1.05],
  [2.5, 9, 3.55, 0.91],
  [-4.8, 11, 5.1, 1.16],
  [4.1, 12, 5.4, 1.25],
  [-1.85, 10.3, 1.9, 0.56],
  [1.9, 6.6, 1.45, 0.49],
] as const;
export const fall = 17,
  signal = 49,
  lander = 55;
export const region = "Illustrated abyssal frontier";
export const echo = "Whale transmission";
export function inRange(x: number, y: number, d: number) {
  return Math.hypot(x, y - 2, d - lander) <= 7.6;
}
export function clearFloor(x: number, y: number, d: number) {
  if (d > lander - 1.6 && d < lander + 1.6 && Math.abs(x) < 1.9 && y < 2.1)
    return false;
  return chimneys.every(
    ([cx, cd, h, r]) => y > h + 0.28 || Math.hypot(cx - x, cd - d) > r + 0.26,
  );
}
