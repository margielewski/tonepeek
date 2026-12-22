import { execFile } from "node:child_process";

import { type CommandRunner } from "./command-runner.types";

export const runCommand: CommandRunner = (command, args) =>
  new Promise((resolve) => {
    execFile(command, args, (error, output, stderr) => {
      if (!error) {
        resolve({ status: "completed", output });
        return;
      }

      resolve(
        error.code === "ENOENT"
          ? { status: "missing" }
          : { status: "failed", detail: stderr.trim() || error.message },
      );
    });
  });
