const shortSoundDuration = 10;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export const formatTime = (
  seconds: number,
  duration = Number.POSITIVE_INFINITY,
): string => {
  if (duration < shortSoundDuration) {
    return `${seconds.toFixed(2)} s`;
  }

  const total = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const rest = twoDigits(total % 60);

  return hours > 0
    ? `${hours}:${twoDigits(minutes)}:${rest}`
    : `${minutes}:${rest}`;
};
