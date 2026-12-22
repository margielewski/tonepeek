export interface PausablePlayer {
  pause: () => void;
}

export class ExclusivePlayback {
  private active: PausablePlayer | undefined;

  public start(player: PausablePlayer): void {
    if (this.active !== player) {
      this.active?.pause();
      this.active = player;
    }
  }

  public release(player: PausablePlayer): void {
    if (this.active === player) {
      this.active = undefined;
    }
  }
}
