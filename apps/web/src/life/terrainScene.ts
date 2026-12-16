import {
  contour,
  destination,
  sample,
  type Grid,
  type Position,
} from "../../../../packages/science/world";

// A local azimuthal equidistant patch. One mesh step is 0.25 degrees of arc.
export function patch(grid: Grid, center: Position, radius: number) {
  const rows = [];
  for (let i = -radius; i <= radius; i++) {
    const row = [];
    for (let j = -radius; j <= radius; j++) {
      const p = destination(center, j / 4, -i / 4);
      row.push({ x: j, y: i, h: sample(grid, p).elevation });
    }
    rows.push(row);
  }
  return rows;
}
const palette = [
  [-11000, 16, 19, 66],
  [-6000, 30, 51, 121],
  [-4000, 26, 106, 166],
  [-2000, 22, 161, 182],
  [-1, 116, 227, 202],
  [0, 201, 187, 136],
  [3000, 164, 136, 106],
  [9000, 252, 251, 244],
];
function color(h: number, light: number) {
  const i = palette.findIndex((t) => t[0] >= h);
  if (i <= 0) return "#141735";
  const a = palette[i - 1],
    b = palette[i],
    t = (h - a[0]) / (b[0] - a[0]);
  return (
    "rgb(" +
    [1, 2, 3]
      .map((k) => Math.round((a[k] + (b[k] - a[k]) * t) * light))
      .join(",") +
    ")"
  );
}
export type Scene = {
  angle: number;
  tilt: number;
  scale: number;
  lines: boolean;
  flat: boolean;
  radius: number;
};
export function drawTerrain(
  canvas: HTMLCanvasElement,
  rows: ReturnType<typeof patch>,
  view: Scene,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    dpi = Math.min(2, window.devicePixelRatio);
  canvas.width = w * dpi;
  canvas.height = h * dpi;
  ctx.scale(dpi, dpi);
  const n = rows.length - 1,
    rad = Math.PI / 180,
    angle = view.flat ? 0 : view.angle * rad,
    c = Math.cos(angle),
    s = Math.sin(angle),
    tilt = view.flat ? 0 : view.tilt * rad,
    up = Math.sin(tilt),
    depth = Math.cos(tilt),
    factor = view.scale / 27799;
  const projected = rows.map((row) =>
    row.map((p) => ({
      x: p.x * c - p.y * s,
      y: (p.x * s + p.y * c) * depth - p.h * factor * up,
      h: p.h,
      east: p.x / 4,
      north: -p.y / 4,
      order: p.x * s + p.y * c,
    })),
  );
  const points = projected.flat();
  const floorHeight = Math.min(...points.map((p) => p.h)) * factor - 1.6;
  const top = Math.min(...points.map((p) => p.y)),
    bottom = Math.max(...points.map((p) => p.order * depth - floorHeight * up));
  const extent = Math.abs(c) + Math.abs(s);
  const unit = Math.min((w - 52) / (n * extent), (h - 48) / (bottom - top + 2));
  if (unit <= 0) return;
  for (const p of points) {
    p.x = p.x * unit + w / 2;
    p.y = (p.y - (top + bottom) / 2) * unit + h / 2;
  }
  type Point = (typeof points)[number];
  const path = (face: Point[], fill: string) => {
    ctx.beginPath();
    for (const p of face) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  };
  const faces: { p: Point[]; light: number; order: number }[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = projected[i][j],
        b = projected[i][j + 1],
        d = projected[i + 1][j],
        e = projected[i + 1][j + 1];
      for (const p of [
        [a, b, d],
        [e, d, b],
      ]) {
        const k = p[0] === a ? 1 : -1,
          dx = ((p[1].h - p[0].h) * k) / 1700,
          dy = ((p[2].h - p[0].h) * k) / 1700;
        faces.push({
          p,
          order: (p[0].order + p[1].order + p[2].order) / 3,
          light:
            0.54 +
            (0.65 * (0.75 + 0.48 * dx + 0.46 * dy)) / Math.hypot(dx, dy, 1),
        });
      }
    }
  if (!view.flat) {
    const floor = (p: Point) => ({
      ...p,
      y:
        (p.order * depth - floorHeight * up - (top + bottom) / 2) * unit +
        h / 2,
    });
    for (let i = 0; i < n; i++) {
      for (const [a, b] of [
        [projected[i][s > 0 ? n : 0], projected[i + 1][s > 0 ? n : 0]],
        [projected[c > 0 ? n : 0][i], projected[c > 0 ? n : 0][i + 1]],
      ]) {
        // Draw both visible skirts below the mesh.
        path([a, b, floor(b), floor(a)], a.x < b.x ? "#174560" : "#102f46");
      }
    }
  }
  faces.sort((a, b) => a.order - b.order);
  for (const { p, light } of faces) {
    path(p, color((p[0].h + p[1].h + p[2].h) / 3, light));
    if (!view.lines) continue;
    const min = Math.min(p[0].h, p[1].h, p[2].h),
      max = Math.max(p[0].h, p[1].h, p[2].h);
    for (
      let level = Math.ceil(min / 1000) * 1000;
      level <= Math.min(0, max);
      level += 1000
    ) {
      const line = contour(p, level);
      if (line.length !== 2) continue;
      ctx.beginPath();
      ctx.moveTo(line[0].x, line[0].y);
      ctx.lineTo(line[1].x, line[1].y);
      ctx.strokeStyle = level === 0 ? "#ffe4a8" : "#dcfaffaa";
      ctx.lineWidth = level === 0 ? 1.5 : 1;
      ctx.stroke();
    }
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 12px monospace";
  ctx.fillStyle = "#bddae5";
  const mid = n / 2;
  for (const [name, p] of [
    ["N", projected[0][mid]],
    ["S", projected[n][mid]],
    ["W", projected[mid][0]],
    ["E", projected[mid][n]],
  ] as const) {
    const dx = p.x - w / 2,
      dy = p.y - h / 2,
      mag = Math.hypot(dx, dy) || 1;
    ctx.fillText(name, p.x + (dx / mag) * 15, p.y + (dy / mag) * 15);
  }
  const target = projected[mid][mid];
  ctx.beginPath();
  ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
  ctx.strokeStyle = "#041524";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#ffd280";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(target.x, target.y - 6);
  ctx.lineTo(target.x, target.y - 31);
  ctx.strokeStyle = "#ffda91";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Reverse paint order resolves overlapping slopes to the visible triangle.
  return (x: number, y: number) => {
    const side = (a: Point, b: Point) =>
      (x - b.x) * (a.y - b.y) - (a.x - b.x) * (y - b.y);
    for (let i = faces.length - 1; i >= 0; i--) {
      const [a, b, c] = faces[i].p;
      const edges = [side(a, b), side(b, c), side(c, a)];
      if (Math.min(...edges) < 0 && Math.max(...edges) > 0) continue;
      const distance = (p: Point) => Math.hypot(p.x - x, p.y - y);
      return [a, b, c].sort((a, b) => distance(a) - distance(b))[0];
    }
  };
}
