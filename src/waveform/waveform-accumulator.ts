const bassCutoffFrequency = 160;
const levelScale = 255;

export class WaveformAccumulator {
  private readonly smoothing: number;
  private position = 0;
  private windowIndex = 0;
  private windowSamples = 0;
  private energy = 0;
  private bassEnergy = 0;
  private firstStage = 0;
  private secondStage = 0;

  public constructor(
    private readonly sampleRate: number,
    private readonly windowsPerSecond: number,
  ) {
    this.smoothing =
      1 - Math.exp((-2 * Math.PI * bassCutoffFrequency) / sampleRate);
  }

  public push(samples: Float32Array): Uint8Array {
    const levels: number[] = [];
    let windowEnd = this.windowEnd();

    for (const sample of samples) {
      this.firstStage += this.smoothing * (sample - this.firstStage);
      this.secondStage += this.smoothing * (this.firstStage - this.secondStage);
      this.energy += sample * sample;
      this.bassEnergy += this.secondStage * this.secondStage;
      this.windowSamples += 1;
      this.position += 1;

      if (this.position >= windowEnd) {
        levels.push(...this.completeWindow());
        windowEnd = this.windowEnd();
      }
    }

    return Uint8Array.from(levels);
  }

  public flush(): Uint8Array {
    return Uint8Array.from(this.windowSamples > 0 ? this.completeWindow() : []);
  }

  private windowEnd(): number {
    return Math.round(
      ((this.windowIndex + 1) * this.sampleRate) / this.windowsPerSecond,
    );
  }

  private completeWindow(): [number, number] {
    const loudness = Math.sqrt(this.energy / this.windowSamples);
    const bass = this.energy > 0 ? this.bassEnergy / this.energy : 0;

    this.windowIndex += 1;
    this.windowSamples = 0;
    this.energy = 0;
    this.bassEnergy = 0;

    return [
      Math.round(Math.min(1, loudness) * levelScale),
      Math.round(Math.min(1, bass) * levelScale),
    ];
  }
}
