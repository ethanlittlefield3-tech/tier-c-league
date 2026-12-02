/** A number of points with a true minus sign, to a tenth at most: `−5`, `23.5`. */
export const points = (value: number): string => String(Math.round(value * 10) / 10).replace('-', '−');

/** A scoreline: `24–20`, or `24 to −5` when a side is below zero, so the dash and the minus don't run together. */
export const scoreline = (a: number, b: number): string => `${points(a)}${a < 0 || b < 0 ? ' to ' : '–'}${points(b)}`;
