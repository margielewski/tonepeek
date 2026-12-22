import { describe, expect, it } from "vitest";

import { PlaybackMonitor, type PlaybackSample } from "./playback-monitor";

const buildSample = (
  overrides: Partial<PlaybackSample> = {},
): PlaybackSample => ({ time: 10, playing: true, ready: true, ...overrides });

const buildPlayingMonitor = (): PlaybackMonitor => {
  const monitor = new PlaybackMonitor();

  monitor.observe(buildSample({ time: 9.5 }), 0);
  monitor.observe(buildSample({ time: 10 }), 500);

  return monitor;
};

describe("PlaybackMonitor", () => {
  it("reports a stall when ready audio stops advancing", () => {
    const monitor = buildPlayingMonitor();

    const early = monitor.observe(buildSample(), 1500);
    const late = monitor.observe(buildSample(), 2000);

    expect(early).toBe(false);
    expect(late).toBe(true);
  });

  it.each([
    ["paused", { playing: false }],
    ["waiting for data", { ready: false }],
  ])("does not report a stall while %s", (_state, overrides) => {
    const monitor = buildPlayingMonitor();

    const stalled = monitor.observe(buildSample(overrides), 9000);

    expect(stalled).toBe(false);
  });

  it("offers the last position and state to restart from", () => {
    const monitor = buildPlayingMonitor();

    const point = monitor.claimRestart(600);

    expect(point).toEqual({ time: 10, playing: true });
  });

  it("offers no restart before anything has played", () => {
    const monitor = new PlaybackMonitor();
    monitor.observe(buildSample({ time: 0, playing: false }), 0);

    const point = monitor.claimRestart(100);

    expect(point).toBeUndefined();
  });

  it("gives up after two restarts without progress", () => {
    const monitor = buildPlayingMonitor();
    monitor.claimRestart(600);
    monitor.claimRestart(3000);

    const point = monitor.claimRestart(6000);

    expect(point).toBeUndefined();
  });

  it("allows restarts again once playback has advanced", () => {
    const monitor = buildPlayingMonitor();
    monitor.claimRestart(600);
    monitor.claimRestart(3000);
    monitor.observe(buildSample({ time: 10.5 }), 3500);

    const point = monitor.claimRestart(6000);

    expect(point).toEqual({ time: 10.5, playing: true });
  });

  it("waits again after a restart before reporting another stall", () => {
    const monitor = buildPlayingMonitor();
    monitor.claimRestart(2000);

    const stalled = monitor.observe(buildSample(), 3000);

    expect(stalled).toBe(false);
  });
});
