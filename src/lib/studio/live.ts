import type { LivePhoto } from "@/lib/api/contract";
import type { PhotoWork, Work } from "./types";

export const liveId = (id: number) => `p${id}`;
export const serverId = (work: Work) => (work.origin === "live" ? Number(work.id.slice(1)) : null);

export function toWork(photo: LivePhoto, previous?: PhotoWork): PhotoWork {
  const justDone = photo.status === "done" && previous !== undefined && previous.status !== "done";
  return {
    id: liveId(photo.id),
    origin: "live",
    mode: "photo",
    status: photo.status,
    progress: null,
    stage: photo.stage,
    prompt: previous?.prompt ?? photo.prompt,
    ratio: previous?.ratio ?? photo.ratio,
    cost: photo.cost,
    createdAt: photo.createdAt,
    picture: photo.src ? { kind: "url", src: photo.src } : { kind: "none" },
    project: null,
    note: photo.note,
    seed: null,
    model: "Авто",
    style: previous?.style ?? "Без стиля",
    size: photo.size ?? undefined,
    batch: previous?.batch,
    notify: previous?.notify,
    fresh: justDone || (previous?.fresh && photo.status === "done") || undefined,
  };
}

/** Вливает ответ сервера в ленту: новое добавляет, известное обновляет, демо не трогает. */
export function mergeLive(works: Work[], photos: LivePhoto[]): { works: Work[]; finished: PhotoWork[] } {
  const known = new Map(works.filter((w): w is PhotoWork => w.origin === "live").map((w) => [w.id, w]));
  const finished: PhotoWork[] = [];
  for (const photo of photos) {
    const previous = known.get(liveId(photo.id));
    const work = toWork(photo, previous);
    const wasActive = previous?.status === "queued" || previous?.status === "running";
    if (wasActive && (work.status === "done" || work.status === "failed")) finished.push(work);
    known.set(work.id, work);
  }
  const demo = works.filter((w) => w.origin === "demo");
  return { works: [...known.values(), ...demo].sort((a, b) => b.createdAt - a.createdAt), finished };
}

export const activeLive = (works: Work[]) =>
  works.filter((w) => w.origin === "live" && (w.status === "queued" || w.status === "running"));
