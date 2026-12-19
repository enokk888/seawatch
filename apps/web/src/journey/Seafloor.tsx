import { useEffect, useMemo, useRef } from "react";
import type { Pack, Row } from "../../../../packages/contracts";
import { lookup } from "../../../../packages/science";
import { paint, terrain } from "../dive/scene";

export function bedDepth(pack: Pack, row: Row) {
  const cell = lookup(pack, row);
  return cell?.tid && cell.elevation < 0 ? -cell.elevation : null;
}

export function Seafloor({
  pack,
  row,
  z,
  opacity,
}: {
  pack: Pack;
  row: Row;
  z: number;
  opacity: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const mesh = useMemo(() => terrain(pack, row), [pack, row]);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const dpi = Math.min(1.5, devicePixelRatio);
      const width = Math.round(canvas.clientWidth * dpi),
        height = Math.round(canvas.clientHeight * dpi);
      if (width && height) {
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        paint(canvas, mesh, z, true);
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [mesh, z]);
  return (
    <div className="floorMesh" style={{ opacity }}>
      <canvas
        ref={ref}
        aria-label="Illustrative perspective of the local GEBCO grid looking north"
      />
      <div className="vignette" />
    </div>
  );
}
