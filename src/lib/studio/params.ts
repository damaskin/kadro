import type { PhotoParams, Ratio } from "./types";

export const PROMPT_LIMIT = 800;

export const PHOTO_RATIOS: Ratio[] = ["1:1", "4:5", "9:16", "16:9"];
export const COUNTS = [1, 2, 3, 4];

/** Что уходит в API как width и height: пределы бэкенда 600–1600, стороны кратны 32. */
export const PHOTO_SIZE: Record<Ratio, [number, number]> = {
  "1:1": [1024, 1024],
  "4:5": [1024, 1280],
  "9:16": [864, 1536],
  "16:9": [1536, 864],
};

/** Один заказ по умолчанию: проверка API не должна тратить лишнее. */
export const DEFAULT_PARAMS: PhotoParams = { ratio: "4:5", count: 1 };

export const paramsSummary = (p: PhotoParams) => `${p.ratio}, ${p.count} шт.`;
