import { type AudioDetails } from "../src/provider/audio-details.types";
import { type HostMessage } from "../src/provider/webview-message.types";
import { waveformWindowsPerSecond } from "../src/waveform/waveform-resolution";

import { decodeWaveform } from "./decode-waveform";
import { findElement } from "./find-element";
import { formatDetails } from "./format-details";
import { PlaybackMonitor } from "./playback-monitor";
import { PlaybackRequest } from "./playback-request";
import { PlaybackSource } from "./playback-source";
import { PlayerControls } from "./player-controls";
import { WaveformView } from "./waveform-view";

const statusDelay = 400;
const monitorInterval = 500;

const host = acquireVsCodeApi();
const audio = findElement<HTMLAudioElement>("audio");
const playbackStatus = findElement<HTMLElement>(".playback-status");
const playbackError = findElement<HTMLElement>(".playback-error");
const ffmpegHint = findElement<HTMLElement>(".ffmpeg-hint");
const detailsList = findElement<HTMLElement>(".details");
const tags = findElement<HTMLElement>(".tags");
const { src: originalAudioUri = "" } = audio.dataset;
const reportError = (error: unknown): void => console.error(error);

let statusTimer = 0;
let ffmpegMissing = false;

const monitor = new PlaybackMonitor();
const source = new PlaybackSource(
  audio,
  (message) => host.postMessage(message),
  reportError,
);
const announcePlayback = (): void =>
  host.postMessage({ type: "playback-started" });
const controls = new PlayerControls(
  audio,
  new PlaybackRequest(audio, announcePlayback, reportError),
);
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
      source.openStream(message.duration);
      return controls.resumePlayback();
    case "stream-chunk":
      return source.append(message.streamId, message.data);
    case "stream-end":
      return source.end(message.streamId);
    case "pause":
      return controls.stopPlayback();
    case "ffmpeg-missing":
      ffmpegMissing = true;
      return;
    case "transcoded":
      hideStatus();
      source.openFile(message.audioUri);
      return controls.resumePlayback();
    case "playback-unavailable":
      hideStatus();
      controls.stopPlayback();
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

const restartPlayback = (): boolean => {
  const point = monitor.claimRestart(performance.now());

  if (point) {
    source.restart(point);
  }

  return point !== undefined;
};

const watchPlayback = (): void => {
  const stalled = monitor.observe(
    {
      time: audio.currentTime,
      playing: !audio.paused,
      ready:
        !audio.seeking && audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA,
    },
    performance.now(),
  );

  if (stalled) {
    restartPlayback();
  }
};

setInterval(watchPlayback, monitorInterval);
audio.addEventListener("play", followPlayback);
audio.addEventListener("play", announcePlayback);
audio.addEventListener("seeking", followPlayback);
audio.addEventListener("durationchange", () => showDuration(audio.duration));
audio.addEventListener("error", () => {
  if (restartPlayback()) {
    return;
  }

  statusTimer = window.setTimeout(() => {
    playbackStatus.hidden = false;
    ffmpegHint.hidden = !ffmpegMissing;
  }, statusDelay);
  host.postMessage({ type: "playback-failed" });
});
window.addEventListener("pointerdown", () => {
  document.body.classList.add("pointer-focus");
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    document.body.classList.remove("pointer-focus");
  }

  if (event.metaKey && event.key === "w") {
    event.preventDefault();
  }
});
window.addEventListener("message", (event: MessageEvent<HostMessage>) =>
  handleMessage(event.data),
);
source.openFile(originalAudioUri);
host.postMessage({ type: "ready" });
