export type CommandOutcome =
  | { status: "completed"; output: string }
  | { status: "missing" }
  | { status: "failed"; detail: string };

export type CommandRunner = (
  command: string,
  args: readonly string[],
) => Promise<CommandOutcome>;

export type CommandStreamer = (
  command: string,
  args: readonly string[],
) => AsyncGenerator<Uint8Array>;
