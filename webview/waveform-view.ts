import { formatTime } from "./format-time";
import { type WaveformBar, WaveformLevels } from "./waveform-levels";
import { countWaveformBars, WaveformPainter } from "./waveform-painter";
import { readWaveformPalette, type WaveformPalette } from "./waveform-palette";

const easing = 0.18;
const settledDistance = 0.002;

export class WaveformView {
  private readonly painter: WaveformPainter;
  private readonly reducedMotion = matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  private palette: WaveformPalette;
  private levels = new WaveformLevels(1);
  private targets: WaveformBar[] = [];
  private bars: WaveformBar[] = [];
  private duration = 0;
  private progress = 0;
  private hover: number | undefined;
  private scrubbing = false;
  private frameRequested = false;

  public constructor(
    private readonly element: HTMLElement,
    canvas: HTMLCanvasElement,
    private readonly hoverTime: HTMLElement,
    private readonly onSeek: (time: number) => void,
  ) {
    this.painter = new WaveformPainter(canvas);
    this.palette = readWaveformPalette(element);
    this.followPointer();
    new ResizeObserver(() => this.updateTargets()).observe(element);
    new MutationObserver(() => {
      this.palette = readWaveformPalette(element);
      this.requestFrame();
    }).observe(document.documentElement, {
      attributeFilter: ["style", "class"],
      subtree: false,
    });
  }

  public expect(duration: number, windowsPerSecond: number): void {
    this.levels = new WaveformLevels(
      Math.max(1, Math.ceil(duration * windowsPerSecond)),
    );
    this.setDuration(duration);
  }

  public append(levels: Uint8Array): void {
    this.levels.append(levels);
    this.updateTargets();
  }

  public setDuration(duration: number): void {
    this.duration = duration;
    this.element.setAttribute("aria-valuemax", String(Math.floor(duration)));
    this.updateTargets();
  }

  public showTime(time: number): void {
    if (this.scrubbing) {
      return;
    }

    this.progress = this.duration > 0 ? Math.min(1, time / this.duration) : 0;
    this.element.setAttribute("aria-valuenow", String(Math.floor(time)));
    this.element.setAttribute(
      "aria-valuetext",
      formatTime(time, this.duration),
    );
    this.requestFrame();
  }

  private updateTargets(): void {
    this.targets = this.levels.toBars(
      countWaveformBars(this.element.clientWidth),
    );

    if (this.bars.length !== this.targets.length) {
      this.bars = this.targets.map((bar) => ({ ...bar }));
    }

    this.requestFrame();
  }

  private requestFrame(): void {
    if (!this.frameRequested) {
      this.frameRequested = true;
      requestAnimationFrame(() => this.renderFrame());
    }
  }

  private renderFrame(): void {
    const { bars, progress, hover } = this;

    this.frameRequested = false;

    if (this.easeBars()) {
      this.requestFrame();
    }

    this.painter.paint({ bars, progress, hover }, this.palette);
  }

  private easeBars(): boolean {
    const step = this.reducedMotion.matches ? 1 : easing;
    let moving = false;

    this.bars.forEach((bar, index) => {
      const target = this.targets[index] ?? bar;
      const distance = target.height - bar.height;

      bar.bass = target.bass;
      bar.height += distance * step;
      moving ||= Math.abs(distance) > settledDistance;
    });

    return moving;
  }

  private followPointer(): void {
    const { element } = this;

    element.addEventListener("pointermove", (event) => this.point(event));
    element.addEventListener("pointerleave", () => this.clearHover());
    element.addEventListener("pointerdown", (event) => {
      element.setPointerCapture(event.pointerId);
      this.scrubbing = true;
      this.point(event);
    });
    element.addEventListener("pointerup", () => {
      this.scrubbing = false;
      this.onSeek(this.progress * this.duration);
    });
    element.addEventListener("pointercancel", () => {
      this.scrubbing = false;
    });
  }

  private point(event: PointerEvent): void {
    const { left, width } = this.element.getBoundingClientRect();
    const position = Math.min(1, Math.max(0, (event.clientX - left) / width));

    this.hover = position;
    this.progress = this.scrubbing ? position : this.progress;
    this.hoverTime.hidden = this.duration === 0;
    this.hoverTime.textContent = formatTime(
      position * this.duration,
      this.duration,
    );
    this.hoverTime.style.left = `${position * 100}%`;
    this.requestFrame();
  }

  private clearHover(): void {
    this.hover = undefined;
    this.hoverTime.hidden = true;
    this.requestFrame();
  }
}
