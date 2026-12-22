const installCommands: Partial<Record<NodeJS.Platform, string>> = {
  darwin: "brew install ffmpeg",
  win32: "winget install --id Gyan.FFmpeg --exact",
};

export const ffmpegInstallCommand = (platform: NodeJS.Platform): string =>
  installCommands[platform] ?? "";
