import { setTimeout as wait } from "node:timers/promises";

interface DevtoolsMessage {
  id?: number;
  method?: string;
  sessionId?: string;
  error?: { message: string };
  result?: unknown;
  params?: {
    sessionId?: string;
    executionContextId?: number;
    context?: { id: number };
  };
}

interface Evaluation {
  result: { value?: unknown };
  exceptionDetails?: { text: string };
}

interface PendingCommand {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
}

const autoAttach = {
  autoAttach: true,
  waitForDebuggerOnStart: false,
  flatten: true,
};
const conditionTimeout = 2000;
const expressionTimeout = 15_000;

export class DevtoolsConnection {
  private readonly pending = new Map<number, PendingCommand>();
  private readonly contexts = new Map<string, Set<number>>();
  private lastId = 0;

  private constructor(private readonly socket: WebSocket) {
    socket.addEventListener("message", ({ data }) =>
      this.receive(JSON.parse(String(data)) as DevtoolsMessage),
    );
  }

  public static async open(port: number): Promise<DevtoolsConnection> {
    const response = await fetch(`http://127.0.0.1:${port}/json/version`);
    const { webSocketDebuggerUrl } = (await response.json()) as {
      webSocketDebuggerUrl: string;
    };
    const socket = new WebSocket(webSocketDebuggerUrl);

    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });

    const connection = new DevtoolsConnection(socket);

    await connection.send("Target.setAutoAttach", autoAttach);

    return connection;
  }

  public async evaluateWhere(
    condition: string,
    expression: string,
  ): Promise<unknown> {
    const candidates = [...this.contexts].flatMap(([sessionId, ids]) =>
      [...ids].map((contextId) => ({ sessionId, contextId })),
    );
    const matches = await Promise.all(
      candidates.map(async (candidate) => ({
        ...candidate,
        matches: await this.evaluate(
          candidate,
          condition,
          conditionTimeout,
        ).catch(() => false),
      })),
    );
    const match = matches.find((candidate) => candidate.matches === true);

    return match && this.evaluate(match, expression, expressionTimeout);
  }

  public close(): void {
    this.socket.close();
  }

  private async evaluate(
    target: { sessionId: string; contextId: number },
    expression: string,
    timeout: number,
  ): Promise<unknown> {
    const evaluation = this.send(
      "Runtime.evaluate",
      {
        expression,
        contextId: target.contextId,
        returnByValue: true,
        userGesture: true,
      },
      target.sessionId,
    ) as Promise<Evaluation>;
    const answer = await Promise.race([
      evaluation,
      wait(timeout, undefined, { ref: false }),
    ]);

    if (!answer || answer.exceptionDetails) {
      throw new Error(answer?.exceptionDetails?.text ?? "No answer");
    }

    return answer.result.value;
  }

  private send(
    method: string,
    params: object = {},
    sessionId?: string,
  ): Promise<unknown> {
    this.lastId += 1;

    const id = this.lastId;

    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  private receive(message: DevtoolsMessage): void {
    const { id, method, params, sessionId = "" } = message;

    if (id !== undefined) {
      const command = this.pending.get(id);

      this.pending.delete(id);

      if (message.error) {
        command?.reject(new Error(message.error.message));
      } else {
        command?.resolve(message.result);
      }
    } else if (method === "Target.attachedToTarget" && params?.sessionId) {
      this.watch(params.sessionId);
    } else if (method === "Target.detachedFromTarget" && params?.sessionId) {
      this.contexts.delete(params.sessionId);
    } else if (method === "Runtime.executionContextCreated") {
      this.contexts.get(sessionId)?.add(params?.context?.id ?? 0);
    } else if (method === "Runtime.executionContextDestroyed") {
      this.contexts.get(sessionId)?.delete(params?.executionContextId ?? 0);
    } else if (method === "Runtime.executionContextsCleared") {
      this.contexts.get(sessionId)?.clear();
    }
  }

  private watch(sessionId: string): void {
    this.contexts.set(sessionId, new Set());

    this.send("Runtime.enable", {}, sessionId).catch(() =>
      this.contexts.delete(sessionId),
    );
    this.send("Target.setAutoAttach", autoAttach, sessionId).catch(
      () => undefined,
    );
  }
}
