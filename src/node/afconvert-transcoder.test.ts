import { describe, expect, it, vi } from "vitest";

import { AfconvertTranscoder } from "./afconvert-transcoder";
import {
  type CommandOutcome,
  type CommandRunner,
} from "./command-runner.types";

const buildRunner = (outcome: CommandOutcome) =>
  vi.fn<CommandRunner>(() => Promise.resolve(outcome));

describe("AfconvertTranscoder", () => {
  it("converts the source to FLAC", async () => {
    const runCommand = buildRunner({ status: "completed", output: "" });
    const transcoder = new AfconvertTranscoder(runCommand);

    const transcoded = await transcoder.transcode("/set.m4a", "/tmp/0.flac");

    expect(transcoded).toBe(true);
    expect(runCommand).toHaveBeenCalledWith("afconvert", [
      "-f",
      "flac",
      "-d",
      "flac",
      "/set.m4a",
      "/tmp/0.flac",
    ]);
  });

  it("reports that no decoder is available outside macOS", async () => {
    const transcoder = new AfconvertTranscoder(
      buildRunner({ status: "missing" }),
    );

    const transcoded = await transcoder.transcode("/set.m4a", "/tmp/0.flac");

    expect(transcoded).toBe(false);
  });

  it("throws with the decoder output when the conversion fails", async () => {
    const transcoder = new AfconvertTranscoder(
      buildRunner({ status: "failed", detail: "Invalid data" }),
    );

    const transcoding = transcoder.transcode("/set.m4a", "/tmp/0.flac");

    await expect(transcoding).rejects.toThrow("afconvert: Invalid data");
  });
});
