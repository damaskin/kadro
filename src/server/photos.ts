import { z } from "zod";
import type { LivePhoto } from "@/lib/api/contract";
import { nearestRatio } from "@/lib/studio/format";
import type { WorkStatus } from "@/lib/studio/types";

const money = z.union([z.string(), z.number()]).nullish();

const Reference = z.object({
  id: z.number().optional(),
  image: z.string().nullish(),
  ftp_image: z.string().nullish(),
  position: z.number().nullish(),
});

const Order = z.object({
  id: z.number(),
  status: z.string(),
  prompt: z.string().nullish(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  result_image: z.string().nullish(),
  ftp_result_image: z.string().nullish(),
  order_price: money,
  is_viewed: z.boolean().nullish(),
  comment_from_api: z.string().nullish(),
  references: z.array(Reference).nullish(),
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

/** Заказ бэкенда → работа студии; удалённые заказы пропускаем. Незнакомый статус — «в работе». */
export function toLivePhoto(o: Order): LivePhoto | null {
  if (o.status === "deleted") return null;
  const src = webUrl(o.result_image) ?? webUrl(o.ftp_result_image);
  let { status, stage } = STATUS[o.status] ?? { status: "running" as const, stage: "Создаём" };
  // «Готово» без файла — ещё не готово для человека.
  if (status === "done" && !src) ({ status, stage } = { status: "running", stage: "Готовим файл" });
  const { width, height } = o;
  const references = [...(o.references ?? [])]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((ref) => webUrl(ref.image) ?? webUrl(ref.ftp_image))
    .filter((url): url is string => url !== null);
  const apiComment = o.comment_from_api?.trim();
  const note =
    status === "failed"
      ? apiComment
        ? `Не получилось (${o.status}): ${apiComment}`
        : `Не получилось: заказ в статусе «${o.status}».`
      : undefined;
  return {
    id: o.id,
    status,
    apiStatus: o.status,
    stage,
    prompt: o.prompt?.trim() || "Без описания",
    ratio: width && height ? nearestRatio(width, height) : "1:1",
    size: width && height ? [width, height] : null,
    src,
    cost: toNumber(o.order_price),
    createdAt: Date.parse(o.created_at),
    viewed: o.is_viewed ?? true,
    references,
    ...(note ? { note } : {}),
  };
}

/** `flux2_price` в /costs/ пока null; когда появится — число или строка с десятичной дробью. */
export const photoPriceFrom = (costs: unknown) =>
  costs && typeof costs === "object" ? toNumber((costs as Record<string, unknown>).flux2_price) : null;
