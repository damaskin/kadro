import type { FaceQuality, Params, Ratio } from "./types";

export const PROMPT_LIMIT = 800;

export const PHOTO_MODELS = [
  { value: "Авто", label: "Авто — подберём сами" },
  { value: "Kadro Фото 2", label: "Kadro Фото 2" },
  { value: "Портрет+", label: "Портрет+ (лица), 4 кредита" },
  { value: "Быстрая", label: "Быстрая, 2 кредита" },
];
export const VIDEO_MODELS = [
  { value: "Авто", label: "Авто — подберём сами" },
  { value: "Kadro Motion", label: "Kadro Motion" },
  { value: "Кино+", label: "Кино+ (дороже в 1,5 раза)" },
];

export const PHOTO_RATIOS: Ratio[] = ["1:1", "4:5", "9:16", "16:9"];
export const PHOTO_SIZE: Record<Ratio, [number, number]> = {
  "1:1": [1024, 1024],
  "4:5": [1024, 1280],
  "9:16": [864, 1536],
  "16:9": [1536, 864],
};
export const VIDEO_RATIOS: Ratio[] = ["9:16", "16:9", "1:1"];
export const SERIES_RATIOS: Ratio[] = ["16:9", "9:16"];
export const COUNTS = [1, 2, 3, 4];
export const DURATIONS = [5, 10];
export const CAMERAS = ["Статично", "Наезд", "Облёт", "Панорама", "С рук"];
export const FACE_QUALITIES: { value: FaceQuality; label: string }[] = [
  { value: "standard", label: "Стандарт" },
  { value: "high", label: "Высокое" },
];
export const VOICES = ["Тёплый мужской", "Спокойный женский", "Озорной", "Без голоса"];
export const MUSIC = ["Синтвейв", "Оркестр", "Лоу-фай", "Без музыки"];

/** Стиль дописывается к промпту: отдельного поля у сервера нет. */
export const STYLES: { name: string; prompt: string }[] = [
  { name: "Без стиля", prompt: "" },
  { name: "Плёнка", prompt: "плёночная фотография 35 мм, лёгкое зерно, мягкие цвета" },
  { name: "Студия", prompt: "студийная съёмка, ровный фон, мягкий направленный свет" },
  { name: "Акварель", prompt: "акварельная иллюстрация, фактура бумаги, прозрачные заливки" },
  { name: "60-е", prompt: "выцветшая цветная фотография 1960-х годов" },
];

export const DEFAULT_PARAMS: Params = {
  photo: { model: "Авто", ratio: "4:5", count: 4, style: "Без стиля" },
  video: { model: "Авто", ratio: "9:16", duration: 5, camera: "Наезд", sound: true, quality: "draft" },
  face: { faceQuality: "standard", keepExpression: true },
  series: { ratio: "16:9", subtitles: true, quality: "draft" },
};

export function paramsSummary(mode: keyof Params, p: Params, live: boolean): string {
  switch (mode) {
    case "photo": {
      const { model, ratio, count, style } = p.photo;
      return [live ? null : model, ratio, `${count} шт.`, style.toLowerCase()].filter(Boolean).join(", ");
    }
    case "video": {
      const { model, ratio, duration, camera, sound } = p.video;
      return `${model}, ${duration} с, ${ratio}, ${camera.toLowerCase()}, ${sound ? "со звуком" : "без звука"}`;
    }
    case "face":
      return `${p.face.faceQuality === "high" ? "высокое" : "стандартное"} качество, ${p.face.keepExpression ? "мимика кадра" : "своя мимика"}`;
    case "series":
      return `${p.series.ratio}, ${p.series.subtitles ? "с субтитрами" : "без субтитров"}`;
  }
}
