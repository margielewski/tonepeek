const stallDuration = 1500;
const maximumRestarts = 2;

export interface PlaybackPoint {
  time: number;
  playing: boolean;
}

export interface PlaybackSample extends PlaybackPoint {
  ready: boolean;
}

export class PlaybackMonitor {
  private point: PlaybackPoint = { time: 0, playing: false };
  private steadyAt = 0;
  private hasPlayed = false;
  private restarts = 0;

  public observe(
    { time, playing, ready }: PlaybackSample,
    now: number,
  ): boolean {
    if (playing && time > this.point.time) {
      this.hasPlayed = true;
      this.restarts = 0;
    }

    if (!playing || !ready || time !== this.point.time) {
      this.steadyAt = now;
    }

    this.point = { time, playing };

    return now - this.steadyAt >= stallDuration;
  }

  public claimRestart(now: number): PlaybackPoint | undefined {
    if (!this.hasPlayed || this.restarts >= maximumRestarts) {
      return undefined;
    }

    this.restarts += 1;
    this.steadyAt = now;

    return this.point;
  }
}
