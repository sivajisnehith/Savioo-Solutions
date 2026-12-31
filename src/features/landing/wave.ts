import { recordings } from "./recordings.ts";

const COLUMNS = 72;
const HIDDEN = 15; // columns on each side of the middle that the phone covers
const BANDS = COLUMNS / 2 - HIDDEN;
const LOW = 190; // the range of a speaking voice, in Hz
const HIGH = 6000;

export const heroSample = recordings[0];

// A short stretch of Divya’s recording shapes the wave while nothing plays.
export const restingWave: readonly number[] = Array.from(
  { length: COLUMNS },
  (_, index) => parseInt(heroSample.loud.charAt(76 + index * 5), 36) / 35,
);

// Each column follows its own pitch, from low beside the phone to high at the ends.
export function spectrumWave(
  bins: Uint8Array,
  width: number,
): readonly number[] {
  const edge = (band: number) =>
    Math.round((LOW * (HIGH / LOW) ** (band / BANDS)) / width);
  const bands = Array.from({ length: BANDS }, (_, band) => {
    const from = edge(band);
    const to = Math.max(from + 1, edge(band + 1));
    return Math.max(0, ...bins.subarray(from, to)) / 255;
  });
  return Array.from({ length: COLUMNS }, (_, index) => {
    const distance = Math.floor(Math.abs(index - (COLUMNS - 1) / 2));
    return bands[Math.max(0, distance - HIDDEN)] ?? 0;
  });
}

export function wavePath(wave: readonly number[]) {
  return wave
    .map((level, index) => {
      const height = Math.round(2 + 10 * level ** 1.3) * 9;
      return `M${index * 9} ${120 - height}v${2 * height + 1}`;
    })
    .join("");
}
