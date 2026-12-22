import { describe, expect, it } from "vitest";

import { ffmpegInstallCommand } from "./ffmpeg-install-command";

describe("ffmpegInstallCommand", () => {
  it.each([
    ["darwin", "brew install ffmpeg"],
    ["win32", "winget install --id Gyan.FFmpeg --exact"],
  ] as const)("uses the package manager of %s", (platform, expected) => {
    const command = ffmpegInstallCommand(platform);

    expect(command).toBe(expected);
  });

  it("has no command where the package manager is unknown", () => {
    const command = ffmpegInstallCommand("linux");

    expect(command).toBe("");
  });
});
