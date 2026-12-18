/** Демо-движок: двигает ненастоящие генерации. Чистые функции, время приходит снаружи. */
import type { Scene, Work } from "./types";

export function advance(works: Work[], dt: number): { works: Work[]; finished: Work[]; active: boolean } {
  const finished: Work[] = [];
  let changed = false;
  let active = false;
  const next = works.map((w) => {
    if (w.origin !== "demo" || !w.sim || (w.status !== "queued" && w.status !== "running")) return w;
    changed = true;
    if (w.status === "queued") {
      active = true;
      const wait = w.sim.wait - dt;
      return wait > 0
        ? { ...w, sim: { ...w.sim, wait } }
        : { ...w, status: "running" as const, progress: 0, sim: { ...w.sim, wait: 0 } };
    }
    const progress = Math.min(100, (w.progress ?? 0) + (dt / w.sim.total) * 100);
    if (progress < 100) {
      active = true;
      return { ...w, progress };
    }
    const done = { ...w, status: "done" as const, progress: 100, sim: undefined, fresh: true };
    finished.push(done);
    return done;
  });
  return { works: changed ? next : works, finished, active };
}

/** Сцены снимаются по очереди; последние 10 % уходят на склейку, голос и музыку. */
const SCENES_SHARE = 90;

export function sceneProgress(buildProgress: number, index: number, count: number): number {
  return Math.max(0, Math.min(100, ((buildProgress / SCENES_SHARE) * count - index) * 100));
}

export function applyBuild(
  scenes: Scene[],
  todo: number[],
  progress: number,
  quality: "draft" | "final",
): Scene[] {
  return scenes.map((scene, i) => {
    const order = todo.indexOf(i);
    if (order < 0) return scene;
    const local = sceneProgress(progress, order, todo.length);
    if (local >= 100)
      return scene.state === quality && scene.progress === null
        ? scene
        : { ...scene, state: quality, progress: null };
    return local > 0 ? { ...scene, progress: local } : scene;
  });
}

export const remainingSeconds = (w: Work) =>
  w.sim ? Math.max(1, Math.ceil(w.sim.eta * (1 - (w.progress ?? 0) / 100))) : null;
