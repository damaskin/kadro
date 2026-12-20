export type Mode = "photo" | "video" | "face" | "series";
export type Ratio = "1:1" | "4:5" | "9:16" | "16:9";
export type Quality = "draft" | "final";
export type WorkStatus = "queued" | "running" | "done" | "failed";

/** Откуда результат: настоящая генерация через бэкенд или показ интерфейса. */
export type Origin = "live" | "demo";

export type Picture =
  { kind: "demo"; key: string; variant: 0 | 1 | 2 | 3 } | { kind: "url"; src: string } | { kind: "none" };

export type SceneState = "sketch" | "draft" | "final";

export interface Scene {
  id: string;
  text: string;
  picture: string;
  state: SceneState;
  /** 0–100, пока сцена снимается; null — не в работе. */
  progress: number | null;
}

interface WorkBase {
  id: string;
  origin: Origin;
  status: WorkStatus;
  /** Точный процент есть только в демо: бэкенд отдаёт этапы, а не проценты. */
  progress: number | null;
  /** Что происходит сейчас, если процента нет. */
  stage?: string;
  prompt: string;
  ratio: Ratio;
  cost: number | null;
  createdAt: number;
  picture: Picture;
  project: string | null;
  note?: string;
  notify?: boolean;
  batch?: string;
  seed: number | null;
  /** Время жизни имитации в демо-режиме, мс. */
  sim?: { wait: number; total: number; eta: number };
  /** Только что закончилась: кадр проявляется. */
  fresh?: boolean;
}

export interface PhotoWork extends WorkBase {
  mode: "photo";
  model: string;
  style: string;
  upscaled?: boolean;
  size?: [number, number];
}

export interface VideoWork extends WorkBase {
  mode: "video";
  model: string;
  duration: number;
  camera: string;
  sound: boolean;
  quality: Quality;
}

export interface FaceWork extends WorkBase {
  mode: "face";
  person: string;
  faceQuality: FaceQuality;
  keepExpression: boolean;
  target: "photo" | "video";
  duration?: number;
}

export interface SeriesWork extends WorkBase {
  mode: "series";
  title: string;
  episode: number;
  scenes: Scene[];
  duration: number;
  voice: string;
  music: string;
  subtitles: boolean;
  quality: Quality;
  /** Индексы сцен, которые снимаются в этой сборке. */
  todo: number[];
}

export type Work = PhotoWork | VideoWork | FaceWork | SeriesWork;

export type FaceQuality = "standard" | "high";

export interface Params {
  photo: { model: string; ratio: Ratio; count: number; style: string };
  video: {
    model: string;
    ratio: Ratio;
    duration: number;
    camera: string;
    sound: boolean;
    quality: Quality;
  };
  face: { faceQuality: FaceQuality; keepExpression: boolean };
  series: { ratio: Ratio; subtitles: boolean; quality: Quality };
}

export type UploadSlot = "photo-own" | "photo-ref" | "video-start" | "face-target";

export interface Upload {
  name: string;
  kind: "photo" | "video";
  picture: Picture;
  ratio: Ratio;
  /** Файл уже лежит на сервере: его номер уходит в заказ как референс. */
  fileId?: number;
}
