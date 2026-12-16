import type { Ratio } from "./types";

export const RATIO: Record<Ratio, [number, number]> = {
  "1:1": [1, 1],
  "4:5": [4, 5],
  "9:16": [9, 16],
  "16:9": [16, 9],
};

export const SIZE: Record<Ratio, string> = {
  "1:1": "1080×1080",
  "4:5": "1080×1350",
  "9:16": "1080×1920",
  "16:9": "1920×1080",
};

export const SIZE_DRAFT: Record<Ratio, string> = {
  "1:1": "480×480",
  "4:5": "480×600",
  "9:16": "480×854",
  "16:9": "854×480",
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

/** Таймкод в углу видоискателя: ЧЧ:ММ:СС:КК, 24 кадра. */
export function timecode(t: number) {
  const s = Math.floor(t);
  const f = Math.floor((t - s) * 24);
  return `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(f).padStart(2, "0")}`;
}

export const etaText = (sec: number) =>
  sec < 60 ? `~${sec} с` : `~${Math.floor(sec / 60)} мин${sec % 60 ? ` ${sec % 60} с` : ""}`;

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

export const megabytes = (bytes: number) => bytes / 1_048_576;
