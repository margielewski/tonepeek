export interface WaveformBar {
  height: number;
  bass: number;
}

export class WaveformLevels {
  private readonly levels: Uint8Array;
  private received = 0;

  public constructor(private readonly windowCount: number) {
    this.levels = new Uint8Array(windowCount * 2);
  }

  public append(levels: Uint8Array): void {
    const accepted = levels.subarray(0, this.levels.length - this.received);

    this.levels.set(accepted, this.received);
    this.received += accepted.length;
  }

  public toBars(barCount: number): WaveformBar[] {
    const bars = Array.from({ length: barCount }, (_, index) =>
      this.summarize(index / barCount, (index + 1) / barCount),
    );

    const loudest = Math.max(...bars.map((bar) => bar.height));

    const mostBass = Math.max(...bars.map((bar) => bar.bass));

    return bars.map(({ height, bass }) => ({
      height: loudest > 0 ? height / loudest : 0,
      bass: mostBass > 0 ? bass / mostBass : 0,
    }));
  }

  private summarize(start: number, end: number): WaveformBar {
    const first = Math.floor(start * this.windowCount);
    const last = Math.max(first + 1, Math.floor(end * this.windowCount));
    let loudness = 0;
    let bass = 0;

    for (let index = first; index < last; index += 1) {
      loudness += this.levels[index * 2] ?? 0;
      bass += this.levels[index * 2 + 1] ?? 0;
    }

    return {
      height: loudness / (last - first),
      bass: bass / (last - first),
    };
  }
}
