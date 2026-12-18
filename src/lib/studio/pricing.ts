/**
 * Демо-цены из концепта. Настоящие приходят с бэкенда (`Prices`), и пока их там нет,
 * интерфейс пишет «Создать» без суммы, а не выдумывает её.
 */
import type { Params, Quality, Scene, Upload } from "./types";

const PHOTO: Record<string, number> = { Авто: 3, "Kadro Фото 2": 3, "Портрет+": 4, Быстрая: 2 };

export const photoPrice = (model: string) => PHOTO[model] ?? PHOTO["Авто"];

export function videoPrice(duration: number, quality: Quality, model: string) {
  const long = duration >= 10;
  if (quality === "draft") return long ? 6 : 3;
  return Math.round((long ? 40 : 20) * (model === "Кино+" ? 1.5 : 1));
}

export const scenePrice = (quality: Quality) => (quality === "draft" ? 3 : 15);

export function facePrice(target: Upload | null, high: boolean) {
  return (target?.kind === "video" ? 24 : 8) + (high ? 4 : 0);
}

/** Финалу нужны все сцены в финальном качестве, черновику — хотя бы снятые. */
export const needsRender = (scene: Scene, quality: Quality) =>
  quality === "final" ? scene.state !== "final" : scene.state === "sketch";

export const seriesPrice = (scenes: Scene[], quality: Quality) =>
  scenes.filter((s) => needsRender(s, quality)).length * scenePrice(quality);

export function demoPrice(
  mode: keyof Params,
  params: Params,
  ctx: { scenes: Scene[]; target: Upload | null },
): number {
  switch (mode) {
    case "photo":
      return photoPrice(params.photo.model) * params.photo.count;
    case "video":
      return videoPrice(params.video.duration, params.video.quality, params.video.model);
    case "face":
      return facePrice(ctx.target, params.face.faceQuality === "high");
    case "series":
      return seriesPrice(ctx.scenes, params.series.quality);
  }
}
