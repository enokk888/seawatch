import { useEffect, useRef } from "react";

// Illustrative light shafts and suspended particles. Progress drives the
// camera, so a paused or manually scrubbed descent is completely still.
export function Water({ progress }: { progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    function paint() {
      if (!canvas || !ctx) return;
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);
      const light = ctx.createLinearGradient(0, 0, 0, h * 0.9);
      light.addColorStop(0, "#a4faff");
      light.addColorStop(1, "#288dbc00");
      ctx.fillStyle = light;
      for (let i = 0; i < 32; i++) {
        const x = w * (0.65 + 0.24 * Math.sin(i * 35.4));
        const bottom = x + (x - w * 0.88) * 1.6;
        ctx.globalAlpha = 0.012 + 0.04 * (1 - progress);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + w * 0.01, 0);
        ctx.lineTo(bottom + w * 0.09, h);
        ctx.lineTo(bottom, h);
        ctx.fill();
      }
      ctx.fillStyle = "#bceffe";
      for (let i = 1; i < 470; i++) {
        const distance = 0.1 + ((i * 137) % 451) / 451;
        const x = ((i * 0.61803399) % 1) * w + Math.sin(i + progress * 4) * 10;
        const y = ((i * 0.3377 + 4 - progress * 2.7 * distance) % 1) * h;
        ctx.globalAlpha = distance ** 2 * 0.65;
        ctx.beginPath();
        ctx.arc(x, y, 0.4 + distance ** 5 * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [progress]);
  return (
    <div className="water" style={{ opacity: 1 - progress ** 2 }}>
      <canvas ref={ref} />
    </div>
  );
}
