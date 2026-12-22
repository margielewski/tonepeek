import { WaveformAccumulator } from "../src/waveform/waveform-accumulator";
import { waveformWindowsPerSecond } from "../src/waveform/waveform-resolution";

const analysisSampleRate = 22050;
const maximumFileSize = 100 * 1024 * 1024;

const mixToMono = (audio: AudioBuffer): Float32Array => {
  const mono = new Float32Array(audio.length);

  for (let channel = 0; channel < audio.numberOfChannels; channel += 1) {
    audio.getChannelData(channel).forEach((sample, index) => {
      mono[index] = (mono[index] ?? 0) + sample / audio.numberOfChannels;
    });
  }

  return mono;
};

export const decodeWaveform = async (
  audioUri: string,
  duration: number,
): Promise<Uint8Array | undefined> => {
  const response = await fetch(audioUri);
  const file = await response.blob();

  if (file.size > maximumFileSize) {
    return undefined;
  }

  const context = new OfflineAudioContext(1, 1, analysisSampleRate);
  const audio = await context.decodeAudioData(await file.arrayBuffer());
  const accumulator = new WaveformAccumulator(
    analysisSampleRate,
    waveformWindowsPerSecond(duration),
  );

  return accumulator.push(mixToMono(audio));
};
