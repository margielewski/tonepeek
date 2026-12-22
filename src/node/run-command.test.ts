import { describe, expect, it } from "vitest";

import { runCommand } from "./run-command";

describe("runCommand", () => {
  it("reports a completed command with its output", async () => {
    const args = ["-e", "process.stdout.write('done')"];

    const outcome = await runCommand(process.execPath, args);

    expect(outcome).toEqual({ status: "completed", output: "done" });
  });

  it("reports a command that is not installed as missing", async () => {
    const command = "audiopeek-command-that-does-not-exist";

    const outcome = await runCommand(command, []);

    expect(outcome).toEqual({ status: "missing" });
  });

  it("reports a failed command with its error output", async () => {
    const args = ["-e", "console.error('bad input'); process.exit(3)"];

    const outcome = await runCommand(process.execPath, args);

    expect(outcome).toEqual({ status: "failed", detail: "bad input" });
  });
});
