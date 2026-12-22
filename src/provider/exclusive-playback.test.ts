import { describe, expect, it, vi } from "vitest";

import { ExclusivePlayback } from "./exclusive-playback";

describe("ExclusivePlayback", () => {
  it("pauses the previous player when another one starts", () => {
    const playback = new ExclusivePlayback();
    const first = { pause: vi.fn() };
    const second = { pause: vi.fn() };
    playback.start(first);

    playback.start(second);

    expect(first.pause).toHaveBeenCalledOnce();
    expect(second.pause).not.toHaveBeenCalled();
  });

  it("leaves a player alone when it starts again", () => {
    const playback = new ExclusivePlayback();
    const player = { pause: vi.fn() };
    playback.start(player);

    playback.start(player);

    expect(player.pause).not.toHaveBeenCalled();
  });

  it("does not pause a player that was released", () => {
    const playback = new ExclusivePlayback();
    const closed = { pause: vi.fn() };
    playback.start(closed);
    playback.release(closed);

    playback.start({ pause: vi.fn() });

    expect(closed.pause).not.toHaveBeenCalled();
  });

  it("keeps the active player when a different one is released", () => {
    const playback = new ExclusivePlayback();
    const active = { pause: vi.fn() };
    playback.start(active);
    playback.release({ pause: vi.fn() });

    playback.start({ pause: vi.fn() });

    expect(active.pause).toHaveBeenCalledOnce();
  });
});
