import { describe, expect, it } from "vitest";

import { streamCommandOutput } from "./stream-command-output";

const readText = async (chunks: AsyncIterable<Uint8Array>) => {
  let text = "";

  for await (const chunk of chunks) {
    text += Buffer.from(chunk).toString();
  }

  return text;
};

describe("streamCommandOutput", () => {
  it("yields everything the command writes", async () => {
    const args = ["-e", "process.stdout.write('audio data')"];

    const text = await readText(streamCommandOutput(process.execPath, args));

    expect(text).toBe("audio data");
  });

  it("yields plain byte arrays that survive webview messaging", async () => {
    const args = ["-e", "process.stdout.write('audio data')"];

    const { value } = await streamCommandOutput(process.execPath, args).next();

    expect(Object.getPrototypeOf(value)).toBe(Uint8Array.prototype);
  });

  it("throws with the error output when the command fails", async () => {
    const args = ["-e", "console.error('bad input'); process.exit(3)"];

    const reading = readText(streamCommandOutput(process.execPath, args));

    await expect(reading).rejects.toThrow("bad input");
  });

  it("throws when the command is not installed", async () => {
    const command = "audiopeek-command-that-does-not-exist";

    const reading = readText(streamCommandOutput(command, []));

    await expect(reading).rejects.toThrow("ENOENT");
  });

  it("stops the command when the reader leaves early", async () => {
    const args = [
      "-e",
      "process.stdout.write(String(process.pid)); setInterval(() => {}, 1000)",
    ];
    let pid = 0;

    for await (const chunk of streamCommandOutput(process.execPath, args)) {
      pid = Number(Buffer.from(chunk).toString());
      break;
    }

    await expect
      .poll(() => {
        try {
          return process.kill(pid, 0);
        } catch {
          return false;
        }
      })
      .toBe(false);
  });
});
