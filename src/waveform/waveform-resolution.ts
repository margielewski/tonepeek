const targetWindowCount = 4000;
const minimumWindowsPerSecond = 20;
const maximumWindowsPerSecond = 1000;

export const waveformWindowsPerSecond = (duration: number): number =>
  Math.min(
    maximumWindowsPerSecond,
    Math.max(minimumWindowsPerSecond, Math.round(targetWindowCount / duration)),
  );
