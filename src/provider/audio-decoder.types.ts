import { type AudioDetails } from "./audio-details.types";

export interface AudioDecoder {
  inspect(): Promise<AudioDetails | undefined>;
  openStream(
    details: AudioDetails,
    startTime: number,
  ): AsyncGenerator<Uint8Array>;
  readWaveform(details: AudioDetails): AsyncGenerator<Uint8Array>;
}
