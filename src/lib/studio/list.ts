export const insertAt = <T>(list: T[], index: number, item: T): T[] => [
  ...list.slice(0, index),
  item,
  ...list.slice(index),
];

export const replaceAt = <T>(list: T[], index: number, fn: (item: T) => T): T[] =>
  list.map((item, i) => (i === index ? fn(item) : item));

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
