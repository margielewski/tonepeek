export const findDigitTime = (
  key: string,
  duration: number,
): number | undefined =>
  /^\d$/.test(key) ? (Number(key) / 10) * duration : undefined;
