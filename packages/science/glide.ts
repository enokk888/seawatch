// Velocity stays in world space when the diver looks around. Integrate
// exponential drag analytically, including distance during the stroke.
export class Glide {
  private x = 0;
  private y = 0;
  private z = 0;
  dx = 0;
  dy = 0;
  dz = 0;
  speed = 0;
  bank = 0;
  stop() {
    this.x =
      this.y =
      this.z =
      this.dx =
      this.dy =
      this.dz =
      this.speed =
      this.bank =
        0;
  }
  step(
    dt: number,
    keys: ReadonlySet<string>,
    yaw: number,
    pitch: number,
    cruise: number,
    instant: boolean,
  ) {
    const axis = (a: string, b: string) =>
      Number(keys.has(a)) - Number(keys.has(b));
    const forward = axis("w", "s"),
      right = axis("d", "a"),
      lift = axis("e", "q");
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const along = forward * Math.cos(pitch),
      up = lift + forward * Math.sin(pitch);
    const gain = cruise / Math.max(1, Math.hypot(along, right, up));
    const x = (along * sin + right * cos) * gain,
      y = up * gain,
      z = (right * sin - along * cos) * gain;
    if (instant) {
      this.stop();
      this.dx = x * dt;
      this.dy = y * dt;
      this.dz = z * dt;
      return;
    }
    const idle = !forward && !right && !lift;
    if (idle && this.speed < 0.002) {
      this.stop();
      return;
    }
    const tau = idle
      ? 0.25
      : this.x * x + this.y * y + this.z * z < 0
        ? 0.075
        : 0.16;
    const blend = -Math.expm1(-dt / tau);
    this.dx = x * dt + (this.x - x) * tau * blend;
    this.dy = y * dt + (this.y - y) * tau * blend;
    this.dz = z * dt + (this.z - z) * tau * blend;
    this.x += (x - this.x) * blend;
    this.y += (y - this.y) * blend;
    this.z += (z - this.z) * blend;
    this.speed = Math.hypot(this.x, this.y, this.z) / cruise;
    const lateral = (this.x * cos + this.z * sin) / cruise;
    this.bank += (-0.025 * lateral - this.bank) * -Math.expm1(-dt * 5);
  }
}

// Breathing moves the eye slightly, never the saved pose or collision volume.
export function buoyancy(t: number, speed: number) {
  return (
    (0.051 - 0.025 * speed) * Math.sin(t * 1.04) + 0.014 * Math.sin(t * 0.49)
  );
}
