export interface WaveformPalette {
  played: string[];
  upcoming: string[];
  horizon: string;
  playhead: string;
}

const toneCount = 6;

export const readWaveformPalette = (element: HTMLElement): WaveformPalette => {
  const probe = document.createElement("span");
  const resolve = (color: string): string => {
    probe.style.color = color;

    return getComputedStyle(probe).color;
  };
  const tones = Array.from({ length: toneCount }, (_, index) => {
    const bassShare = Math.round((index / (toneCount - 1)) * 100);

    return `color-mix(in oklab, var(--bass-color) ${bassShare}%, var(--treble-color))`;
  });

  element.append(probe);

  const palette = {
    played: tones.map(resolve),
    upcoming: tones.map((tone) =>
      resolve(
        `color-mix(in oklab, ${tone} 48%, var(--vscode-editor-background))`,
      ),
    ),
    horizon: resolve("var(--horizon-color)"),
    playhead: resolve("var(--vscode-foreground)"),
  };

  probe.remove();

  return palette;
};
