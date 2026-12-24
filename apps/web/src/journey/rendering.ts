import type { WebGLRenderer } from "three";

// An effect can restart on the same live canvas. Only surrender a detached
// canvas after the scene has disposed its resources and listeners.
export function retire(
  canvas: HTMLCanvasElement,
  gl: WebGLRenderingContext | WebGL2RenderingContext,
) {
  if (!canvas.isConnected && !gl.isContextLost())
    gl.getExtension("WEBGL_lose_context")?.loseContext();
}

// Do not retain or transmit device identifiers. Unknown drivers keep
// the normal adaptive path, including browsers that mask renderer info.
export function softwareRasterizer(driver: string) {
  return /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render driver/i.test(
    driver,
  );
}

// Render at the display limit first. Require sustained slow intervals to
// downsample, then a longer, stable recovery to avoid resize oscillation.
export class DrawingBudget {
  private last?: number;
  private slow = 0;
  private fast = 0;
  private level = 0;
  sample(now: number) {
    const ms = now - (this.last ?? now);
    this.last = now;
    if (ms > 1500 || ms <= 0) {
      this.fast = this.slow = 0;
    } else if (ms > 46) {
      this.fast = 0;
      // A few consecutive very expensive frames warrant a quicker response,
      // including on software WebGL. A single stall cannot cause a resize.
      this.slow += ms >= 120 ? 3 : 1;
      if (this.slow >= 10) {
        this.level = Math.min(3, this.level + 1);
        this.slow = 0;
      }
    } else {
      this.slow = Math.max(0, this.slow - 1);
      this.fast = ms <= 37 ? this.fast + ms : 0;
      if (this.fast >= 5000) {
        this.level = Math.max(0, this.level - 1);
        this.fast = 0;
      }
    }
    return [1, 0.84, 0.7, 0.55][this.level];
  }
}

export function viewport(
  renderer: Pick<WebGLRenderer, "setDrawingBufferSize">,
  software = false,
) {
  const budget = new DrawingBudget();
  let width = 0,
    height = 0,
    ratio = 0,
    ceiling = 0;
  function fullSize() {
    if (!width || ratio === ceiling) return false;
    ratio = ceiling;
    renderer.setDrawingBufferSize(width, height, ratio);
    return true;
  }
  function size(w: number, h: number, limit: number, now = performance.now()) {
    ceiling = limit;
    const scale = software ? 0.55 : budget.sample(now);
    // Small buffers gain little from further reductions.
    const next = Math.min(
      limit,
      Math.max(limit * scale, Math.sqrt(540000 / (w * h))),
    );
    if (w === width && h === height && next === ratio) return false;
    width = w;
    height = h;
    ratio = next;
    renderer.setDrawingBufferSize(w, h, next);
    return true;
  }
  return { size, fullSize };
}
