import { type AudioDetails } from "../src/provider/audio-details.types";

export interface ChannelNames {
  mono: string;
  stereo: string;
}

const kilobyte = 1024;
const megabyte = kilobyte * kilobyte;

const formatChannels = (channels: number, names: ChannelNames): string => {
  if (channels === 1) {
    return names.mono;
  }

  return channels === 2 ? names.stereo : `${channels} ch`;
};

const formatSize = (bytes: number): string =>
  bytes < megabyte
    ? `${Math.max(1, Math.round(bytes / kilobyte))} KB`
    : `${Math.round(bytes / megabyte)} MB`;

export const formatDetails = (
  details: AudioDetails,
  channelNames: ChannelNames,
): string[] => {
  const { codec, sampleRate, channels, bitDepth, bitRate, fileSize } = details;

  return [
    codec.replace(/^pcm_.*/, "pcm").toUpperCase(),
    `${Number((sampleRate / 1000).toFixed(1))} kHz`,
    bitDepth && `${bitDepth} bit`,
    formatChannels(channels, channelNames),
    bitRate && `${Math.round(bitRate / 1000)} kb/s`,
    fileSize && formatSize(fileSize),
  ].filter((value): value is string => typeof value === "string");
};
