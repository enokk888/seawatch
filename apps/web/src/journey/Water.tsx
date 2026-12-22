import { useLayoutEffect, useRef } from "react";

// Illustrative light shafts and suspended particles. Progress drives the
// camera, so a paused or manually scrubbed descent is completely still.
export function Water({ progress }: { progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const render = useRef<((value: number) => void) | undefined>(undefined);
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let last = -1;
    function paint(progress: number) {
      if (!canvas || !ctx) return;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) {
        last = progress;
        return;
      }
      if (canvas.width === w && canvas.height === h && last === progress)
        return;
      last = progress;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      // The apparent surface recedes as the camera drops. Each crest
      // follows the same clock as the shaft that originates beneath it.
      const crest = (u: number) =>
        Math.sin(19 * u + progress * 6) +
        0.52 * Math.sin(53 * u - progress * 9) +
        0.25 * Math.sin(91 * u + progress * 13);
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const falloff = Math.max(0, 1 - progress * 2.8);
      for (let j = 0; j < 68 && falloff > 0; j++) {
        const d = j / 68;
        const y = h * (0.142 * d * d - 0.36 * progress);
        const mid = 0.75 + Math.sin(j * 34.77) * 0.42;
        const width = 0.016 + 0.25 * d;
        ctx.beginPath();
        for (let k = 0; k <= 48; k++) {
          const u = mid + width * (k / 48 - 0.5);
          ctx.lineTo(
            w * u,
            y + crest(u + Math.cos(j * 2.7) * 0.043) * (2 + 7 * d),
          );
        }
        ctx.lineWidth = 0.6 + 2.7 * d;
        ctx.strokeStyle = "#94f9ff";
        ctx.globalAlpha =
          falloff *
          (1 - d) *
          (0.04 + 0.36 * Math.sin(13 * mid + progress * 16) ** 2);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(
        w * 0.74,
        -h * 0.08,
        0,
        w * 0.74,
        -h * 0.08,
        h * 0.61,
      );
      glow.addColorStop(0, "#ecffff");
      glow.addColorStop(0.28, "#54ffe2a8");
      glow.addColorStop(1, "#008dff00");
      ctx.globalAlpha = 0.72 * (1 - progress) ** 3;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      const light = ctx.createLinearGradient(0, 0, 0, h * 0.9);
      light.addColorStop(0, "#a4faff");
      light.addColorStop(1, "#288dbc00");
      ctx.fillStyle = light;
      for (let i = 0; i < 32; i++) {
        const x =
          w *
          (0.65 +
            0.24 * Math.sin(i * 35.4) +
            0.018 * Math.sin(i + progress * 6));
        const bottom = x + (x - w * 0.88) * 1.6;
        ctx.globalAlpha =
          0.012 +
          0.055 *
            (1 - progress) *
            (0.5 + 0.5 * Math.cos(i * 0.83 + progress * 9));
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + w * 0.01, 0);
        ctx.lineTo(bottom + w * 0.09, h);
        ctx.lineTo(bottom, h);
        ctx.fill();
      }
      ctx.fillStyle = "#bceffe";
      const fleck = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      fleck.addColorStop(0, "#dcfcff");
      fleck.addColorStop(0.35, "#9feaff66");
      fleck.addColorStop(1, "#74e6ff00");
      for (let i = 1; i < 470; i++) {
        const distance = 0.1 + ((i * 137) % 451) / 451;
        const x = ((i * 0.61803399) % 1) * w + Math.sin(i + progress * 4) * 10;
        const y = ((i * 0.3377 + 4 - progress * 2.7 * distance) % 1) * h;
        ctx.globalAlpha = distance ** 2 * 0.65;
        if (distance > 1.02) {
          const radius = 3 + (distance - 1) * 57;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(radius, radius);
          ctx.fillStyle = fleck;
          ctx.fillRect(-1, -1, 2, 2);
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, y, 0.4 + distance ** 5 * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    render.current = paint;
    const observer = new ResizeObserver(() => paint(last));
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      render.current = undefined;
    };
  }, []);
  useLayoutEffect(() => {
    render.current?.(progress);
  }, [progress]);
  return (
    <div className="water" style={{ opacity: 1 - progress ** 2 }}>
      <canvas ref={ref} />
    </div>
  );
}
