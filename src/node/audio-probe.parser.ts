import { type AudioDetails } from "../provider/audio-details.types";

type Tags = Record<string, string>;

interface AudioProbe {
  streams?: {
    codec_name?: string;
    sample_rate?: string;
    channels?: number;
    bits_per_sample?: number;
    bits_per_raw_sample?: string;
    bit_rate?: string;
    tags?: Tags;
  }[];
  format?: {
    duration?: string;
    bit_rate?: string;
    size?: string;
    tags?: Tags;
  };
}

const positiveNumber = (
  value: string | number | undefined,
): number | undefined => (Number(value) > 0 ? Number(value) : undefined);

const readTag = (tags: Tags, name: string): string | undefined =>
  Object.entries(tags).find(([key]) => key.toLowerCase() === name)?.[1];

const omitUndefined = (details: {
  [Key in keyof AudioDetails]: AudioDetails[Key] | undefined;
}): AudioDetails =>
  Object.fromEntries(
    Object.entries(details).filter(([, value]) => value !== undefined),
  ) as unknown as AudioDetails;

export const parseAudioProbe = (output: string): AudioDetails => {
  const { streams = [], format = {} } = JSON.parse(output) as AudioProbe;
  const [stream] = streams;
  const duration = positiveNumber(format.duration);

  if (!stream?.codec_name) {
    throw new Error("ffprobe: no audio stream");
  }

  if (!duration) {
    throw new Error("ffprobe: unknown duration");
  }

  const tags = { ...stream.tags, ...format.tags };

  return omitUndefined({
    duration,
    codec: stream.codec_name,
    sampleRate: positiveNumber(stream.sample_rate) ?? 44100,
    channels: stream.channels ?? 2,
    bitDepth:
      positiveNumber(stream.bits_per_raw_sample) ??
      positiveNumber(stream.bits_per_sample),
    bitRate: positiveNumber(stream.bit_rate) ?? positiveNumber(format.bit_rate),
    fileSize: positiveNumber(format.size),
    title: readTag(tags, "title"),
    artist: readTag(tags, "artist"),
  });
};
