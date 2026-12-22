type PlayableAudio = Pick<HTMLAudioElement, "paused" | "play" | "pause">;

export class PlaybackRequest {
  private waiting = false;

  public constructor(
    private readonly audio: PlayableAudio,
    private readonly announce: () => void,
    private readonly onError: (error: unknown) => void,
  ) {}

  public get active(): boolean {
    return this.waiting || !this.audio.paused;
  }

  public toggle(): void {
    if (this.active) {
      this.cancel();
    } else {
      this.start();
    }
  }

  public resume(): void {
    if (this.waiting) {
      this.start();
    }
  }

  public cancel(): void {
    this.waiting = false;
    this.audio.pause();
  }

  private start(): void {
    this.waiting = true;
    this.announce();
    this.audio
      .play()
      .then(() => {
        this.waiting = false;
      })
      .catch(this.onError);
  }
}
