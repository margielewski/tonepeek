import { type WebviewMessage } from "../src/provider/webview-message.types";

declare global {
  function acquireVsCodeApi(): {
    postMessage(message: WebviewMessage): void;
  };
}
