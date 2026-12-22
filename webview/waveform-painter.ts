import { type WaveformBar } from "./waveform-levels";
import { type WaveformPalette } from "./waveform-palette";

export interface WaveformFrame {
  bars: readonly WaveformBar[];
  progress: number;
  hover: number | undefined;
}

const barWidth = 3;
const barGap = 2;
const horizonPosition = 0.7;
const horizonGap = 5;
const restingHeight = 2;
const reflectionOpacity = 0.3;

export const countWaveformBars = (width: number): number =>
  Math.max(1, Math.floor((width + barGap) / (barWidth + barGap)));

export class WaveformPainter {
  private readonly context: CanvasRenderingContext2D | null;

  public constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d");
  }

  public paint(frame: WaveformFrame, palette: WaveformPalette): void {
    const { context, canvas } = this;
    const { clientWidth: width, clientHeight: height } = canvas;

    if (!context || width === 0) {
      return;
    }

    this.fitToScreen(width, height);
    context.clearRect(0, 0, width, height);

    const playedWidth = frame.progress * width;

    this.paintSection(frame.bars, palette.upcoming, [playedWidth, width]);
    this.paintSection(frame.bars, palette.played, [0, playedWidth]);
    context.fillStyle = palette.horizon;
    context.fillRect(0, Math.round(height * horizonPosition) - 1, width, 1);
    this.paintMarker(playedWidth, palette.playhead, 1);

    if (frame.hover !== undefined) {
      this.paintMarker(frame.hover * width, palette.playhead, 0.4);
    }
  }

  private fitToScreen(width: number, height: number): void {
    const { context, canvas } = this;
    const scale = window.devicePixelRatio;
    const pixelWidth = Math.round(width * scale);
    const pixelHeight = Math.round(height * scale);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }

    context?.setTransform(scale, 0, 0, scale, 0, 0);
  }

  private paintSection(
    bars: readonly WaveformBar[],
    tones: readonly string[],
    [left, right]: [number, number],
  ): void {
    const { context, canvas } = this;

    if (!context || right <= left) {
      return;
    }

    const { clientWidth: width, clientHeight: height } = canvas;
    const horizon = Math.round(height * horizonPosition);
    const step = width / bars.length;
    const firstBar = Math.floor(left / step);

    context.save();
    context.beginPath();
    context.rect(left, 0, right - left, height);
    context.clip();

    for (let index = firstBar; index * step < right; index += 1) {
      const bar = bars[index];

      if (!bar) {
        break;
      }

      const x = index * step;

      context.fillStyle =
        tones[Math.round(bar.bass * (tones.length - 1))] ?? "";
      this.paintBar(x, horizon - horizonGap, -bar.height * (horizon - 12));
      context.globalAlpha = reflectionOpacity;
      this.paintBar(
        x,
        horizon + horizonGap - 1,
        bar.height * (height - horizon - 10) * 0.8,
      );
      context.globalAlpha = 1;
    }

    context.restore();
  }

  private paintBar(x: number, base: number, extent: number): void {
    const length = Math.max(restingHeight, Math.abs(extent));

    this.context?.beginPath();
    this.context?.roundRect(
      x,
      extent < 0 ? base - length : base,
      barWidth,
      length,
      barWidth / 2,
    );
    this.context?.fill();
  }

  private paintMarker(x: number, color: string, opacity: number): void {
    const { context, canvas } = this;

    if (!context) {
      return;
    }

    context.globalAlpha = opacity;
    context.fillStyle = color;
    context.fillRect(
      Math.min(canvas.clientWidth - 1, Math.max(0, Math.round(x))),
      0,
      1,
      canvas.clientHeight,
    );
    context.globalAlpha = 1;
  }
}
