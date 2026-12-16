import { z } from "zod";
import type { LivePhoto } from "@/lib/api/contract";
import { nearestRatio } from "@/lib/studio/format";
import { STYLES } from "@/lib/studio/params";
import type { Ratio, WorkStatus } from "@/lib/studio/types";

/** Размеры в пределах бэкенда (600–1600), стороны кратны 32. */
export const PHOTO_SIZE: Record<Ratio, [number, number]> = {
  "1:1": [1024, 1024],
  "4:5": [1024, 1280],
  "9:16": [864, 1536],
  "16:9": [1536, 864],
};

const money = z.union([z.string(), z.number()]).nullish();

const Order = z.object({
  id: z.number(),
  status: z.string(),
  prompt: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  result_image: z.string().nullish(),
  ftp_result_image: z.string().nullish(),
  order_price: money,
  created_at: z.string(),
});
export type Order = z.infer<typeof Order>;
export const parseOrder = (data: unknown): Order => Order.parse(data);

export const OrderPage = z.object({
  count: z.number(),
  next: z.string().nullish(),
  results: z.array(Order),
});

export function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const STATUS: Record<string, { status: WorkStatus; stage: string }> = {
  draft: { status: "queued", stage: "В очереди" },
  pending: { status: "queued", stage: "В очереди" },
  paid: { status: "queued", stage: "В очереди" },
  inline: { status: "queued", stage: "В очереди" },
  age_checking: { status: "running", stage: "Проверяем" },
  need_convert: { status: "running", stage: "Готовим файл" },
  completed: { status: "done", stage: "Готово" },
  error: { status: "failed", stage: "Не вышло" },
  error_gen: { status: "failed", stage: "Не вышло" },
};

const webUrl = (value: string | null | undefined) => (value && /^https?:\/\//i.test(value) ? value : null);

/** Заказ бэкенда → работа студии; удалённые заказы пропускаем. */
export function toLivePhoto(o: Order): LivePhoto | null {
  if (o.status === "deleted") return null;
  const src = webUrl(o.result_image) ?? webUrl(o.ftp_result_image);
  let { status, stage } = STATUS[o.status] ?? { status: "running" as const, stage: "Создаём" };
  // «Готово» без файла — ещё не готово для человека.
  if (status === "done" && !src) ({ status, stage } = { status: "running", stage: "Готовим файл" });
  const { width, height } = o;
  return {
    id: o.id,
    status,
    stage,
    prompt: o.prompt?.trim() || "Без описания",
    ratio: width && height ? nearestRatio(width, height) : "1:1",
    size: width && height ? [width, height] : null,
    src,
    cost: toNumber(o.order_price),
    createdAt: Date.parse(o.created_at),
    ...(status === "failed"
      ? { note: "Не получилось или не прошло проверку. Кредиты за этот кадр должны вернуться." }
      : {}),
  };
}

/** Промпт для сервера: стиль дописываем словами. */
export function promptWithStyle(prompt: string, style: string) {
  const extra = STYLES.find((s) => s.name === style)?.prompt;
  return extra
    ? `${prompt.trim().replace(/[.,;\s]+$/, "")}. ${extra[0].toUpperCase()}${extra.slice(1)}`
    : prompt.trim();
}

/** `flux2_price` в /costs/ пока null; когда появится — число или строка с десятичной дробью. */
export const photoPriceFrom = (costs: unknown) =>
  costs && typeof costs === "object" ? toNumber((costs as Record<string, unknown>).flux2_price) : null;
