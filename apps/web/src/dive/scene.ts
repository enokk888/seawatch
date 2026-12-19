import type { Pack } from "../../../../packages/contracts";
import { lookup, type Point } from "../../../../packages/science";

// Smooth only the illustration. Keep the centre vertex at the cursor's native depth.
// A masked corner removes that patch rather than inventing terrain across a gap.
export function terrain(pack: Pack, p: Point) {
  const dx = (111320 * Math.cos((p.lat * Math.PI) / 180)) / 240;
  const cells = Array.from({ length: 10 }, (_, j) =>
    Array.from({ length: 33 }, (_, i) => {
      const cell = lookup(pack, {
        lon: p.lon + (i - 16) / 240,
        lat: p.lat + j / 240,
      });
      return cell?.tid && cell.elevation < 0 ? -cell.elevation : null;
    }),
  );
  function sample(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = cells[j][i],
      b = cells[j][i + 1],
      c = cells[j + 1][i],
      d = cells[j + 1][i + 1];
    if (a === null || b === null || c === null || d === null) return null;
    const u = x - i,
      v = y - j;
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  return Array.from({ length: 45 }, (_, j) => {
    const north = 14 * 1.134 ** j;
    return Array.from({ length: 65 }, (_, i) => {
      const right = ((i - 32) * north) / 24;
      return {
        right,
        north,
        z: sample(16 + right / dx, (north * 240) / 111100),
      };
    });
  });
}
type Mesh = ReturnType<typeof terrain>;
export function paint(
  canvas: HTMLCanvasElement,
  mesh: Mesh,
  z: number,
  wire = false,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width,
    h = canvas.height;
  const sun = Math.exp(-z / 155);
  const water = ctx.createLinearGradient(0, 0, 0, h);
  water.addColorStop(
    0,
    `rgb(${7 + sun * 38},${26 + sun * 152},${49 + sun * 151})`,
  );
  water.addColorStop(0.52, `rgb(5,${16 + sun * 64},${36 + sun * 80})`);
  water.addColorStop(1, "#010914");
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, w, h);
  let seed = 488;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const rays = ctx.createLinearGradient(0, 0, 0, h * 0.85);
  rays.addColorStop(0, "#c0ffff");
  rays.addColorStop(1, "#80ecff00");
  ctx.fillStyle = rays;
  for (let i = 0; i < 95; i++) {
    const x = random() * w;
    ctx.globalAlpha = sun * random() * 0.072;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + random() * w * 0.055, 0);
    ctx.lineTo(1.7 * x - 0.35 * w, h);
    ctx.fill();
  }
  // Perspective with a slight downward pitch. Render far facets first.
  const f = Math.min(w * 0.82, h * 1.35);
  const points = mesh.map((row) =>
    row.map((p) => ({
      x: w / 2 + (p.right * f) / p.north,
      y: h * 0.32 + (((p.z ?? 0) - z + 18) * f) / p.north,
      z: p.z,
    })),
  );
  ctx.globalAlpha = 1;
  for (let j = mesh.length - 2; j >= 0; j--) {
    const d = mesh[j][0].north;
    for (let i = 0; i < mesh[j].length - 1; i++) {
      const a = points[j][i],
        b = points[j][i + 1],
        c = points[j + 1][i + 1],
        e = points[j + 1][i];
      if (
        a.z === null ||
        b.z === null ||
        c.z === null ||
        e.z === null ||
        a.x > w ||
        b.x < 0
      )
        continue;
      const slope = ((b.z - a.z) * 12) / d + ((e.z - a.z) * 2) / d;
      const grain = 0.94 + random() * 0.12;
      const lamp = Math.exp(-Math.hypot(d, mesh[j][i].right, a.z - z) / 820);
      const l =
        grain * Math.max(0.18, Math.min(1, 0.52 + slope)) * (0.39 * sun + lamp);
      const fog = Math.min(1, d / 3500);
      ctx.fillStyle =
        ctx.strokeStyle = `rgb(${6 + 55 * l},${20 + 115 * l + 38 * fog * sun},${34 + 106 * l + 45 * fog * sun})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(e.x, e.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (wire) {
        // The lines describe the interpolated mesh, not additional soundings.
        ctx.strokeStyle = `rgba(99,247,233,${(1 - fog) * 0.23})`;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(a.x, a.y);
        if (i % 2 === 0) ctx.lineTo(e.x, e.y);
        ctx.stroke();
      }
    }
  }
  const beam = ctx.createRadialGradient(
    w / 2,
    h * 0.75,
    0,
    w / 2,
    h * 0.75,
    h * 0.62,
  );
  beam.addColorStop(0, "#98fff932");
  beam.addColorStop(1, "#69ccc000");
  ctx.fillStyle = beam;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#cdfaff";
  for (let i = 0; i < 460; i++) {
    const size = random() ** 3;
    const x = random() * w,
      y = (((random() * h - z * (0.35 + size * 2)) % h) + h) % h;
    ctx.globalAlpha = random() * (0.13 + 0.48 * size);
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + size * 1.7, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
