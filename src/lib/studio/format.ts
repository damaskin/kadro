import type { Ratio } from "./types";

export const RATIO: Record<Ratio, [number, number]> = {
  "1:1": [1, 1],
  "4:5": [4, 5],
  "9:16": [9, 16],
  "16:9": [16, 9],
};

export const ratioValue = (r: Ratio) => RATIO[r][0] / RATIO[r][1];

/** Ближайший из форматов студии: сервер хранит размеры, а не формат. */
export function nearestRatio(width: number, height: number): Ratio {
  const target = Math.log(width / height);
  let best: Ratio = "1:1";
  let bestDiff = Infinity;
  for (const r of Object.keys(RATIO) as Ratio[]) {
    const diff = Math.abs(Math.log(ratioValue(r)) - target);
    if (diff < bestDiff) {
      best = r;
      bestDiff = diff;
    }
  }
  return best;
}

export function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

export const clock = (sec: number) =>
  `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

const time = new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short" });

const startOfDay = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);

export const isToday = (ms: number, now = Date.now()) => startOfDay(ms) === startOfDay(now);

export function whenText(ms: number, now = Date.now()) {
  const days = Math.round((startOfDay(now) - startOfDay(ms)) / 86_400_000);
  const t = time.format(ms);
  if (days === 0) return `Сегодня, ${t}`;
  if (days === 1) return `Вчера, ${t}`;
  return `${date.format(ms).replace(".", "")}, ${t}`;
}
