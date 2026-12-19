// Story beats, separate from the record-backed encounter list.
export const moments = {
  shadow: {
    name: "Passing shadow",
    description: "A winged silhouette crosses the shafts of light.",
    seconds: 13,
  },
  bells: {
    name: "Glass bells",
    description: "A procession of translucent bells rises through the water.",
    seconds: 12,
  },
  bloom: {
    name: "Blue tide",
    description: "A ripple of blue light unfurls into a cloud of sparks.",
    seconds: 9,
  },
};
export type Moment = keyof typeof moments;
export type Passage = {
  kind: Moment;
  direction: number;
  variant: number;
  progress: number;
  preview: boolean;
};

// Time advances only in the active scene. A preview never consumes a draw
// from the spontaneous sequence or registers a find.
export class Drift {
  active?: Passage;
  private seed: number;
  private wait: number;
  private last?: Moment;
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  constructor(seed: number) {
    this.seed = seed;
    this.wait = 9 + this.random() * 12;
  }
  preview(kind: Moment, paused: boolean) {
    this.active = {
      kind,
      progress: paused ? 0.5 : 0,
      direction: 1,
      variant: 0.5,
      preview: true,
    };
  }
  clear() {
    this.active = undefined;
  }
  step(dt: number, dark: boolean, meadow: boolean) {
    if (dt <= 0) return this.active;
    if (this.active) {
      this.active.progress += dt / moments[this.active.kind].seconds;
      if (this.active.progress >= 1) this.clear();
    } else {
      this.wait -= dt * (dark ? 1.35 : 1);
      if (this.wait <= 0) {
        const choices: Moment[] = [
          "shadow",
          "bells",
          "bloom",
          dark ? "bloom" : meadow ? "bells" : "shadow",
        ];
        const pool = choices.filter((k) => k !== this.last);
        const kind = pool[Math.floor(this.random() * pool.length)];
        this.last = kind;
        this.active = {
          kind,
          direction: this.random() < 0.5 ? -1 : 1,
          variant: this.random(),
          progress: 0,
          preview: false,
        };
        this.wait = 32 + this.random() * 53;
      }
    }
    return this.active;
  }
}
