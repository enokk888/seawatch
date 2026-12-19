import { reply } from "../../../../packages/science/lost";
import { shadow } from "../../../../packages/science/midnight";
import { callShape } from "../../../../packages/science/migration";
// Artistic mix coordinates. These are unrelated to the Sound Map recordings.
export type WaterMix = {
  depth: number;
  presence: number;
  pan: number;
  motion: number;
  meadow: boolean;
  dark: boolean;
  gap: boolean;
  habitat?: string;
  night?: number;
  midnight?: boolean;
  transmission?: boolean;
  relay?: boolean;
  migration?: number;
  still?: boolean;
};
export const surface: WaterMix = {
  depth: 0,
  presence: 1,
  pan: 0,
  motion: 0,
  meadow: false,
  dark: false,
  gap: false,
};
export type Cue = "lamp" | "find";
const tau = 2 * Math.PI;
const sin = Math.sin;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

class Channel {
  bass = 0;
  body = 0;
  air = 0;
  delay: Float32Array;
  cursor = 0;
  damp = 0;
  constructor(seconds: number, rate: number) {
    this.delay = new Float32Array(Math.round(seconds * rate));
  }
  wash(
    noise: number,
    low: number,
    mid: number,
    high: number,
    airLevel: number,
  ) {
    this.bass += low * (noise - this.bass);
    this.body += mid * (noise - this.body);
    this.air += high * (noise - this.air);
    return (
      1.65 * this.bass +
      0.38 * (this.body - this.bass) +
      airLevel * (this.air - this.body)
    );
  }
  echo(input: number, filter: number) {
    this.damp += filter * (this.delay[this.cursor] - this.damp);
    this.delay[this.cursor] = input;
    this.cursor = (this.cursor + 1) % this.delay.length;
  }
}

// Continuous, seeded stereo synthesis. Only short reflections repeat.
// Render in small blocks so controls interpolate even across instant scene jumps.
export class Ocean {
  rate: number;
  left: Channel;
  right: Channel;
  seed = 0x13ace;
  time = 0;
  depth: number;
  level = 0;
  pan = 0;
  drive = 0;
  motor = 0;
  nextCall = 1.8;
  callPhase = 0;
  replayTime = 0;
  crossingGain = 0;
  crossingPhase = 0;
  callLength = 5;
  callSide = 1;
  callPitch = 130;
  nextDrop = 0.25;
  dropAge = 1;
  dropPitch = 0;
  dropSide = 0;
  findAge = 4;
  lampAge = 1;
  colour = 0;
  constructor(rate: number, start: WaterMix) {
    this.rate = rate;
    this.depth = start.depth;
    this.left = new Channel(0.293, rate);
    this.right = new Channel(0.431, rate);
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  cue(name: Cue) {
    if (name === "lamp") this.lampAge = 0;
    else this.findAge = 0;
  }
  render(l: Float32Array, r: Float32Array, m: WaterMix) {
    const dt = 1 / this.rate,
      span = l.length * dt;
    if (!m.transmission) this.replayTime = 0;
    else if (!m.still)
      this.replayTime = (this.replayTime + span) % (m.relay ? 10 : 7);
    const phrase = this.replayTime;
    const call =
      m.transmission && m.relay
        ? reply(phrase)
        : m.transmission !== undefined
          ? {
              hz: 96 + 39 * sin(phrase * 0.98) + 17 * sin(phrase * 2.9),
              gain: 0.115 * sin(Math.PI * clamp(phrase / 5)) ** 2,
              side: 0.48 * sin(phrase * 1.14),
            }
          : m.migration === undefined
            ? undefined
            : m.midnight
              ? {
                  hz: 51 + 7 * Math.sin(m.migration * 0.52),
                  gain: 0.105 * shadow(m.migration),
                  side: Math.tanh((51 - m.migration) * 0.46),
                }
              : callShape(m.migration);
    const targetCall = m.still ? 0 : (call?.gain ?? 0);
    const drift = Math.abs(m.depth - this.depth);
    this.depth += (m.depth - this.depth) * (1 - Math.exp(-span * 3));
    this.drive +=
      (Math.max(m.motion, clamp(drift / 12)) - this.drive) *
      (1 - Math.exp(-span * 4));
    this.pan += (m.pan - this.pan) * (1 - Math.exp(-span * 7));
    const kelp = m.habitat === "kelp",
      ice = m.habitat === "arctic",
      vent = m.habitat === "vents",
      abyss = m.habitat === "abyss";
    const tint = ice ? 1 : vent ? -1 : kelp ? 0.45 : abyss ? -0.4 : 0;
    this.colour += (tint - this.colour) * (1 - Math.exp(-span * 2));
    const light = Math.exp(-this.depth / 89);
    const reach = 1 - 0.46 * clamp(this.depth / 690);
    const target = m.presence * reach * (m.gap ? 0.065 : m.dark ? 0.64 : 1);
    const gainStep =
      ((target - this.level) * (1 - Math.exp(-span * 1.65))) / l.length;
    const low = 1 - Math.exp(-tau * 83 * dt),
      mid = 1 - Math.exp(-tau * (230 + 530 * light) * dt),
      high = 1 - Math.exp(-tau * (1200 + 3500 * light) * dt);
    const swell =
      0.5 + 0.32 * sin(this.time * 0.86) + 0.18 * sin(this.time * 1.39 + 0.6);
    const air =
      light * (0.06 + 0.23 * swell) * (kelp ? 0.42 : 1) + (vent ? 0.082 : 0);
    const scale = Math.sqrt(this.rate / 48000);
    const a = this.left,
      b = this.right;
    for (let i = 0; i < l.length; i++) {
      const t = this.time;
      this.time += dt;
      this.level += gainStep;
      const n = this.random() * 2 - 1;
      const flow = scale * (0.52 + 0.46 * swell + 0.27 * this.drive);
      const left =
        flow *
        a.wash(0.67 * n + 0.8 * this.random() - 0.4, low, mid, high, air);
      const right =
        flow *
        b.wash(0.67 * n + 0.8 * this.random() - 0.4, low, mid, high, air);
      // A low beating undertow and the changing load of the vehicle.
      this.motor += dt * tau * (63 + 17 * this.drive + 1.6 * sin(2 * t));
      const texture =
        Math.abs(this.colour) *
        (this.colour > 0
          ? 0.034 *
            sin(2.2 * t + sin(t)) ** 8 *
            sin(tau * (ice ? 462 : 105) * t + 15 * sin(t * 0.71))
          : 0.065 *
            sin(145 * t + 1.6 * sin(3 * t)) *
            (0.65 + 0.35 * sin(t * 1.41)));
      const hum =
        texture +
        (0.012 + 0.023 * (1 - light)) *
          (0.72 + 0.28 * sin(t * 0.51)) *
          (sin(345 * t + 4 * sin(0.84 * t)) +
            0.54 * sin(519 * t + 3.2 * sin(0.7 * t))) +
        this.drive *
          (0.071 * sin(this.motor) +
            0.033 * sin(2 * this.motor + 0.4 * sin(11 * t)));

      // A long, bending harmonic breath crosses the image, then leaves space.
      let voice = 0,
        side = 0;
      this.crossingGain +=
        (targetCall - this.crossingGain) * Math.min(1, dt * 38);
      this.crossingPhase += dt * tau * (call?.hz ?? 100);
      if (call) {
        const p = this.crossingPhase;
        voice =
          this.crossingGain *
          (sin(p) +
            0.52 * sin(2 * p + 0.43 * sin(p * 0.027)) +
            0.21 * sin(3 * p) +
            0.09 * sin(5 * p));
        side = call.side;
        if (!m.midnight && !m.still && (m.migration ?? 0) > 27) {
          const u = t % 4.7;
          if (u < 0.62)
            voice +=
              0.036 *
              sin((Math.PI * u) / 0.62) ** 2 *
              sin(tau * (1030 * u + 340 * u * u + 20 * sin(u * 15)));
        }
      } else if (t >= this.nextCall) {
        const u = (t - this.nextCall) / this.callLength;
        if (u >= 1) {
          this.nextCall = t + 4 + this.random() * (15 - 9 * (m.night ?? 0));
          this.callLength = 3.5 + this.random() * 4;
          this.callPitch = 94 + this.random() * 82 - 23 * (m.night ?? 0);
          this.callSide = this.random() > 0.5 ? 1 : -1;
        } else {
          const arc = sin(Math.PI * u);
          this.callPhase +=
            dt * tau * (this.callPitch + 34 * arc - 28 * u + 1.8 * sin(9 * t));
          const p = this.callPhase;
          voice =
            arc *
            arc *
            (0.088 * sin(p) +
              0.04 * sin(2 * p + 0.75 * sin(t)) +
              0.018 * sin(3 * p)) *
            (1 - 0.82 * light);
          side = this.callSide * (u - 0.5) * 1.5;
        }
      }
      // Scattered rising bubbles and tiny meadow snaps.
      if (t >= this.nextDrop) {
        this.dropAge = 0;
        this.dropPitch =
          (ice ? 1280 : abyss ? 620 : vent ? 92 : 360) +
          this.random() * (m.meadow ? 2300 : 880);
        this.dropSide = this.random() * 1.8 - 0.9;
        this.nextDrop =
          t +
          0.055 +
          this.random() ** 2 /
            ((vent ? 4 : 0.18) +
              light * 1.8 +
              this.drive * 2 +
              (m.meadow ? 3 : 0));
      }
      const d = this.dropAge;
      this.dropAge += dt;
      const drop =
        d < 0.19
          ? (0.028 + 0.086 * light + 0.054 * this.drive) *
            Math.exp(-42 * d) *
            sin(tau * this.dropPitch * d * (1 + 2 * d))
          : 0;
      const f = this.findAge,
        k = this.lampAge;
      this.findAge += dt;
      this.lampAge += dt;
      const bell =
        f < 3
          ? 0.14 *
            (1 - Math.exp(-90 * f)) *
            Math.exp(-2.8 * f) *
            (sin(tau * 523 * f) + 0.46 * sin(tau * 784 * f))
          : 0;
      const latch =
        k < 0.14 ? 0.13 * Math.exp(-55 * k) * (n + sin(tau * 187 * k)) : 0;
      const close = latch + bell + 0.35 * this.drive * hum;
      const dryL =
        voice * (1 - side) +
        drop * (1 - this.dropSide) +
        close * (1 - this.pan);
      const dryR =
        voice * (1 + side) +
        drop * (1 + this.dropSide) +
        close * (1 + this.pan);
      const echoL = 0.4 * a.damp,
        echoR = 0.4 * b.damp;
      a.echo(dryR + 1.35 * echoR, high);
      b.echo(dryL + 1.35 * echoL, high);
      l[i] = 0.76 * Math.tanh(this.level * (left + hum + dryL + echoL));
      r[i] = 0.76 * Math.tanh(this.level * (right + hum + dryR + echoR));
    }
  }
}
