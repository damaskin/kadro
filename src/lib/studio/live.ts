import type { LivePhoto } from "@/lib/api/contract";
import { isToday } from "./format";
import type { Work } from "./types";

export const isActive = (w: Work) => w.status === "queued" || w.status === "running";

/** Ответ API → работа. Пачку, уведомление и проявку переносим с прошлой версии. */
export function toWork(photo: LivePhoto, previous?: Work): Work {
  const justDone = photo.status === "done" && previous !== undefined && previous.status !== "done";
  return {
    ...photo,
    batch: previous?.batch,
    notify: previous?.notify,
    fresh: justDone || (previous?.fresh && photo.status === "done") || undefined,
  };
}

/** Вливает ответ API в список: новое добавляет, известное обновляет, о готовых сообщает один раз. */
export function mergeLive(works: Work[], photos: LivePhoto[]): { works: Work[]; finished: Work[] } {
  const known = new Map(works.map((w) => [w.id, w]));
  const finished: Work[] = [];
  for (const photo of photos) {
    const previous = known.get(photo.id);
    const work = toWork(photo, previous);
    if (previous && isActive(previous) && !isActive(work)) finished.push(work);
    known.set(work.id, work);
  }
  return { works: [...known.values()].sort((a, b) => b.createdAt - a.createdAt), finished };
}

/** Лента — за сегодня; если сегодня пусто, последние работы. */
export function feedOf(works: Work[]): { items: Work[]; today: boolean } {
  const today = works.filter((w) => isToday(w.createdAt));
  return today.length ? { items: today, today: true } : { items: works.slice(0, 8), today: false };
}
