import { type AudioDetails } from "../src/provider/audio-details.types";
import { type HostMessage } from "../src/provider/webview-message.types";
import { waveformWindowsPerSecond } from "../src/waveform/waveform-resolution";

import { decodeWaveform } from "./decode-waveform";
import { findElement } from "./find-element";
import { formatDetails } from "./format-details";
import { PlayerControls } from "./player-controls";
import { StreamPlayer } from "./stream-player";
import { WaveformView } from "./waveform-view";

const statusDelay = 400;

const host = acquireVsCodeApi();
const audio = findElement<HTMLAudioElement>("audio");
const playbackStatus = findElement<HTMLElement>(".playback-status");
const playbackError = findElement<HTMLElement>(".playback-error");
const ffmpegHint = findElement<HTMLElement>(".ffmpeg-hint");
const detailsList = findElement<HTMLElement>(".details");
const tags = findElement<HTMLElement>(".tags");
const { src: originalAudioUri = "" } = audio.dataset;
const reportError = (error: unknown): void => console.error(error);

let streamPlayer: StreamPlayer | undefined;
let statusTimer = 0;
let ffmpegMissing = false;

const controls = new PlayerControls(audio, reportError);
const waveform = new WaveformView(
  findElement<HTMLElement>(".waveform"),
  findElement<HTMLCanvasElement>(".waveform-canvas"),
  findElement<HTMLElement>(".hover-time"),
  (time) => controls.seek(time),
);

const showDuration = (duration: number): void => {
  if (Number.isFinite(duration)) {
    controls.showDuration(duration);
    waveform.setDuration(duration);
  }
};

const showDetails = (details: AudioDetails): void => {
  const { mono = "", stereo = "" } = detailsList.dataset;
  const tagLine = [details.artist, details.title].filter(Boolean).join(" — ");

  detailsList.replaceChildren(
    ...formatDetails(details, { mono, stereo }).map((text) => {
      const item = document.createElement("li");

      item.textContent = text;
      return item;
    }),
  );
  tags.textContent = tagLine;
  tags.hidden = tagLine === "";
  waveform.expect(details.duration, waveformWindowsPerSecond(details.duration));
  controls.showDuration(details.duration);
};

const analyzeInWebview = async (): Promise<void> => {
  if (audio.readyState < HTMLMediaElement.HAVE_METADATA) {
    await new Promise((resolve) => {
      audio.addEventListener("loadedmetadata", resolve, { once: true });
    });
  }

  const { duration, src } = audio;
  const levels = await decodeWaveform(src || originalAudioUri, duration);

  if (levels) {
    waveform.expect(duration, waveformWindowsPerSecond(duration));
    waveform.append(levels);
  }
};

const hideStatus = (): void => {
  clearTimeout(statusTimer);
  playbackStatus.hidden = true;
  ffmpegHint.hidden = true;
};

const handleMessage = (message: HostMessage): void => {
  switch (message.type) {
    case "details":
      return showDetails(message.details);
    case "waveform-levels":
      return waveform.append(message.levels);
    case "waveform-unavailable":
      analyzeInWebview().catch(reportError);
      return;
    case "stream-ready":
      hideStatus();
      streamPlayer = new StreamPlayer(audio, message.duration, (request) =>
        host.postMessage(request),
      );
      return streamPlayer.start();
    case "stream-chunk":
      streamPlayer?.append(message.streamId, message.data).catch(reportError);
      return;
    case "stream-end":
      return streamPlayer?.end(message.streamId);
    case "ffmpeg-missing":
      ffmpegMissing = true;
      return;
    case "transcoded":
      hideStatus();
      audio.src = message.audioUri;
      return;
    case "playback-unavailable":
      hideStatus();
      playbackError.textContent = message.message;
      playbackError.hidden = false;
      ffmpegHint.hidden = !ffmpegMissing;
  }
};

const followPlayback = (): void => {
  controls.showTime(audio.currentTime);
  waveform.showTime(audio.currentTime);

  if (!audio.paused) {
    requestAnimationFrame(followPlayback);
  }
};

audio.addEventListener("play", followPlayback);
audio.addEventListener("seeking", followPlayback);
audio.addEventListener("durationchange", () => showDuration(audio.duration));
audio.addEventListener("error", () => {
  statusTimer = window.setTimeout(() => {
    playbackStatus.hidden = false;
    ffmpegHint.hidden = !ffmpegMissing;
  }, statusDelay);
  host.postMessage({ type: "playback-failed" });
});
window.addEventListener("pointerdown", () => {
  document.body.classList.add("pointer-focus");
});
window.addEventListener("keydown", ({ key }) => {
  if (key === "Tab") {
    document.body.classList.remove("pointer-focus");
  }
});
window.addEventListener("message", (event: MessageEvent<HostMessage>) =>
  handleMessage(event.data),
);
audio.src = originalAudioUri;
host.postMessage({ type: "ready" });
