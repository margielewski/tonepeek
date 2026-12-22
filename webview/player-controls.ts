import { findDigitTime } from "./find-digit-time";
import { findElement } from "./find-element";
import { formatTime } from "./format-time";
import { type PlaybackRequest } from "./playback-request";

const speeds = [1, 1.25, 1.5, 2, 0.5, 0.75];
const skipSeconds = 5;
const longSkipSeconds = 30;

export class PlayerControls {
  private readonly play = findElement<HTMLButtonElement>(".play");
  private readonly speed = findElement<HTMLButtonElement>(".speed");
  private readonly mute = findElement<HTMLButtonElement>(".mute");
  private readonly volume = findElement<HTMLInputElement>(".volume");
  private readonly elapsed = findElement<HTMLElement>(".elapsed");
  private readonly total = findElement<HTMLElement>(".duration");
  private duration = Number.POSITIVE_INFINITY;

  public constructor(
    private readonly audio: HTMLAudioElement,
    private readonly playback: PlaybackRequest,
  ) {
    this.play.addEventListener("click", () => this.togglePlayback());
    this.speed.addEventListener("click", () => this.cycleSpeed());
    this.mute.addEventListener("click", () => {
      audio.muted = !audio.muted;
    });
    this.volume.addEventListener("input", () => {
      audio.volume = this.volume.valueAsNumber;
      audio.muted = false;
    });
    audio.addEventListener("play", () => this.showPlayback());
    audio.addEventListener("pause", () => this.showPlayback());
    audio.addEventListener("volumechange", () => this.showVolume());
    window.addEventListener("keydown", (event) => this.handleKey(event));
    this.showVolume();
  }

  public showTime(time: number): void {
    this.elapsed.textContent = formatTime(time, this.duration);
  }

  public showDuration(duration: number): void {
    this.duration = duration;
    this.total.textContent = formatTime(duration, duration);
    this.showTime(this.audio.currentTime);
  }

  public resumePlayback(): void {
    this.playback.resume();
    this.showPlayback();
  }

  public stopPlayback(): void {
    this.playback.cancel();
    this.showPlayback();
  }

  public seek(time: number): void {
    const { duration } = this.audio;

    if (Number.isFinite(duration)) {
      this.audio.currentTime = Math.min(Math.max(0, time), duration);
    }
  }

  private togglePlayback(): void {
    this.playback.toggle();
    this.showPlayback();
  }

  private cycleSpeed(): void {
    const { audio } = this;
    const next = (speeds.indexOf(audio.playbackRate) + 1) % speeds.length;

    audio.playbackRate = speeds[next] ?? 1;
    audio.defaultPlaybackRate = audio.playbackRate;
    this.speed.textContent = `${audio.playbackRate}×`;
  }

  private showPlayback(): void {
    this.play.setAttribute("aria-pressed", String(this.playback.active));
  }

  private showVolume(): void {
    const { muted, volume } = this.audio;
    const audible = muted ? 0 : volume;

    this.mute.setAttribute("aria-pressed", String(audible === 0));
    this.volume.value = String(audible);
    this.volume.style.setProperty("--level", `${audible * 100}%`);
  }

  private handleKey(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    const { target } = event;
    const onButton = target instanceof HTMLButtonElement;
    const onVolume = target === this.volume;
    const action = this.findKeyAction(event);

    if (!action || (onButton && event.key === " ") || onVolume) {
      return;
    }

    event.preventDefault();
    action();
  }

  private findKeyAction(event: KeyboardEvent): (() => void) | undefined {
    const { currentTime, duration } = this.audio;
    const digitTime = findDigitTime(event.key, duration);
    const skip = event.shiftKey ? longSkipSeconds : skipSeconds;
    const actions: Record<string, () => void> = {
      " ": () => this.togglePlayback(),
      ArrowLeft: () => this.seek(currentTime - skip),
      ArrowRight: () => this.seek(currentTime + skip),
      Home: () => this.seek(0),
      End: () => this.seek(duration),
      m: () => this.mute.click(),
    };

    return digitTime === undefined
      ? actions[event.key]
      : (): void => this.seek(digitTime);
  }
}
