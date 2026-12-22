export interface WebviewLabels {
  play: string;
  position: string;
  speed: string;
  mute: string;
  volume: string;
  mono: string;
  stereo: string;
  converting: string;
  installFfmpeg: string;
  downloadFfmpeg: string;
}

export interface WebviewHtmlInput {
  cspSource: string;
  language: string;
  fileName: string;
  audioUri: string;
  scriptUri: string;
  styleUri: string;
  ffmpegInstallCommand: string;
  labels: WebviewLabels;
}
