import type { LivePhoto } from "@/lib/api/contract";

export type Ratio = "1:1" | "4:5" | "9:16" | "16:9";
export type WorkStatus = "queued" | "running" | "done" | "failed";

/** Заказ фото из API плюс то, что знает только браузер. */
export interface Work extends LivePhoto {
  /** Сообщить уведомлением браузера, когда будет готово. */
  notify?: boolean;
  /** Заказы, отправленные одним нажатием. */
  batch?: string;
  /** Только что стал готов: кадр проявляется. */
  fresh?: boolean;
}

export interface PhotoParams {
  ratio: Ratio;
  count: number;
}
