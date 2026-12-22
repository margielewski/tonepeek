const gapTolerance = 0.1;

export const secondsBufferedAhead = (
  ranges: Pick<TimeRanges, "length" | "start" | "end">,
  time: number,
): number | undefined => {
  for (let index = 0; index < ranges.length; index += 1) {
    if (
      time >= ranges.start(index) - gapTolerance &&
      time < ranges.end(index)
    ) {
      return ranges.end(index) - time;
    }
  }

  return undefined;
};
