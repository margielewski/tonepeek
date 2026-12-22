import { spawn } from "node:child_process";
import { once } from "node:events";

import { type CommandStreamer } from "./command-runner.types";

export const streamCommandOutput: CommandStreamer = async function* (
  command,
  args,
) {
  const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
  const closed = once(child, "close") as Promise<[number | null]>;
  let errorOutput = "";

  closed.catch(() => undefined);
  child.stderr.on("data", (data: Buffer) => {
    errorOutput += data.toString();
  });

  try {
    for await (const chunk of child.stdout) {
      yield Uint8Array.from(chunk as Buffer);
    }

    const [exitCode] = await closed;

    if (exitCode !== 0) {
      throw new Error(
        `${command}: ${errorOutput.trim() || `exit code ${exitCode}`}`,
      );
    }
  } finally {
    child.kill();
  }
};
