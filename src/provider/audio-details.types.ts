export interface AudioDetails {
  duration: number;
  codec: string;
  sampleRate: number;
  channels: number;
  bitDepth?: number;
  bitRate?: number;
  fileSize?: number;
  title?: string;
  artist?: string;
}
