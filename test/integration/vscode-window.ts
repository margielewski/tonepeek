import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { downloadAndUnzipVSCode } from "@vscode/test-electron";
import { vi } from "vitest";

import { DevtoolsConnection } from "./devtools-connection";

const extensionPath = join(import.meta.dirname, "../..");
const isWorkbench = `!!document.querySelector(".monaco-workbench .statusbar-item")`;
const visibleText = `document.body.innerText.replace(/\\s+/g, " ").slice(0, 600)`;
const startupTimeout = 60_000;
const openTimeout = 20_000;

const findFreePort = async (): Promise<number> => {
  const server = createServer().listen(0, "127.0.0.1");

  await once(server, "listening");

  const address = server.address();

  server.close();

  return typeof address === "object" && address ? address.port : 0;
};

const playerOf = (file: string): string =>
  `document.readyState === "complete" && !!document.querySelector("main.player") && document.title === ${JSON.stringify(basename(file))}`;

export class VscodeWindow {
  private constructor(
    private readonly executable: string,
    private readonly profile: string,
    private readonly environment: NodeJS.ProcessEnv,
    private readonly host: ChildProcess,
    private readonly devtools: DevtoolsConnection,
  ) {}

  public static async launch(
    environment: NodeJS.ProcessEnv = process.env,
  ): Promise<VscodeWindow> {
    const executable =
      process.env.VSCODE_EXECUTABLE ??
      (await downloadAndUnzipVSCode(process.env.VSCODE_VERSION ?? "stable"));
    const profile = await mkdtemp(join(tmpdir(), "tp-"));
    const port = await findFreePort();
    const host = spawn(
      executable,
      [
        ...VscodeWindow.profileArguments(profile),
        `--extensionDevelopmentPath=${extensionPath}`,
        `--remote-debugging-port=${port}`,
        "--no-sandbox",
        "--disable-gpu",
        "--disable-updates",
        "--disable-workspace-trust",
        "--force-disable-user-env",
        "--skip-release-notes",
        "--skip-welcome",
        "--new-window",
      ],
      { env: environment, stdio: "ignore" },
    );
    const devtools = await vi.waitFor(() => DevtoolsConnection.open(port), {
      timeout: startupTimeout,
      interval: 500,
    });
    const window = new VscodeWindow(
      executable,
      profile,
      environment,
      host,
      devtools,
    );

    await window.waitForWorkbench();

    return window;
  }

  private static profileArguments(profile: string): string[] {
    return [
      `--user-data-dir=${join(profile, "data")}`,
      `--extensions-dir=${join(profile, "extensions")}`,
    ];
  }

  public async open(file: string, timeout = openTimeout): Promise<void> {
    spawn(
      this.executable,
      [
        ...VscodeWindow.profileArguments(this.profile),
        "--no-sandbox",
        "--reuse-window",
        file,
      ],
      { env: this.environment, stdio: "ignore" },
    );
    await vi
      .waitUntil(() => this.inPlayer(file, "true").catch(() => false), {
        timeout,
        interval: 250,
      })
      .catch(async () => {
        throw new Error(
          `${basename(file)} did not open, workbench shows: ${String(await this.inWorkbench(visibleText))}`,
        );
      });
  }

  public inPlayer(file: string, expression: string): Promise<unknown> {
    return this.devtools.evaluateWhere(playerOf(file), expression);
  }

  public async close(): Promise<void> {
    const exited = once(this.host, "exit");

    this.devtools.close();
    this.host.kill();
    await exited;
    await rm(this.profile, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 500,
    });
  }

  private inWorkbench(expression: string): Promise<unknown> {
    return this.devtools.evaluateWhere(isWorkbench, expression);
  }

  private async waitForWorkbench(): Promise<void> {
    await vi.waitUntil(() => this.inWorkbench("true").catch(() => false), {
      timeout: startupTimeout,
      interval: 500,
    });
  }
}
