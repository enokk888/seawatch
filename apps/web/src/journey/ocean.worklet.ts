import { Ocean, type WaterMix, type Cue } from "./ocean";

declare const sampleRate: number;
declare class AudioWorkletProcessor {
  port: MessagePort;
}
declare function registerProcessor(
  name: string,
  processor: typeof AudioWorkletProcessor,
): void;

class OceanProcessor extends AudioWorkletProcessor {
  ocean?: Ocean;
  mix?: WaterMix;
  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<WaterMix | Cue>) => {
      if (typeof data === "string") this.ocean?.cue(data);
      else {
        this.mix = data;
        this.ocean ??= new Ocean(sampleRate, data);
      }
    };
  }
  process(_: Float32Array[][], [[left, right]]: Float32Array[][]) {
    if (this.mix && left && right) this.ocean?.render(left, right, this.mix);
    return true;
  }
}
registerProcessor("seawatch", OceanProcessor);
