"use client";
import { Icon } from "@/components/ui/Icon";
import { plural } from "@/lib/studio/format";
import {
  CAMERAS,
  COUNTS,
  DURATIONS,
  FACE_QUALITIES,
  PHOTO_MODELS,
  PHOTO_RATIOS,
  SERIES_RATIOS,
  STYLES,
  VIDEO_MODELS,
  VIDEO_RATIOS,
} from "@/lib/studio/params";
import type { Mode, Params } from "@/lib/studio/types";
import { useStudio } from "@/store/studio";

interface Field {
  key: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  set: (value: string) => void;
}

const list = (values: readonly (string | number)[], label = (v: string) => v) =>
  values.map((v) => ({ value: String(v), label: label(String(v)) }));

const onOff = (on: string, off: string) => [
  { value: "on", label: on },
  { value: "off", label: off },
];

const variants = (n: number) => `${n} ${plural(n, "вариант", "варианта", "вариантов")}`;

/** Короткое имя модели в поле: «Авто — подберём сами» → «Авто». */
const shortModel = (label: string) => label.split(/ — |, | \(/)[0];

function fieldsOf(
  mode: Mode,
  p: Params,
  setParam: ReturnType<typeof useStudio.getState>["setParam"],
): Field[] {
  switch (mode) {
    case "photo":
      return [
        {
          key: "model",
          label: "Модель",
          value: p.photo.model,
          options: PHOTO_MODELS,
          set: (model) => setParam("photo", { model }),
        },
        {
          key: "ratio",
          label: "Формат",
          value: p.photo.ratio,
          options: list(PHOTO_RATIOS),
          set: (ratio) => setParam("photo", { ratio: ratio as Params["photo"]["ratio"] }),
        },
        {
          key: "count",
          label: "Количество",
          value: String(p.photo.count),
          options: list(COUNTS, (v) => variants(Number(v))),
          set: (count) => setParam("photo", { count: Number(count) }),
        },
        {
          key: "style",
          label: "Стиль",
          value: p.photo.style,
          options: list(STYLES.map((s) => s.name)),
          set: (style) => setParam("photo", { style }),
        },
      ];
    case "video":
      return [
        {
          key: "model",
          label: "Модель",
          value: p.video.model,
          options: VIDEO_MODELS,
          set: (model) => setParam("video", { model }),
        },
        {
          key: "ratio",
          label: "Формат",
          value: p.video.ratio,
          options: list(VIDEO_RATIOS),
          set: (ratio) => setParam("video", { ratio: ratio as Params["video"]["ratio"] }),
        },
        {
          key: "duration",
          label: "Длительность",
          value: String(p.video.duration),
          options: list(DURATIONS, (v) => `${v} с`),
          set: (duration) => setParam("video", { duration: Number(duration) }),
        },
        {
          key: "camera",
          label: "Камера",
          value: p.video.camera,
          options: list(CAMERAS),
          set: (camera) => setParam("video", { camera }),
        },
        {
          key: "sound",
          label: "Звук",
          value: p.video.sound ? "on" : "off",
          options: onOff("Со звуком", "Без звука"),
          set: (v) => setParam("video", { sound: v === "on" }),
        },
      ];
    case "face":
      return [
        {
          key: "quality",
          label: "Качество",
          value: p.face.faceQuality,
          options: FACE_QUALITIES,
          set: (faceQuality) =>
            setParam("face", { faceQuality: faceQuality as Params["face"]["faceQuality"] }),
        },
        {
          key: "expression",
          label: "Мимика",
          value: p.face.keepExpression ? "on" : "off",
          options: onOff("Как в кадре", "Своя"),
          set: (v) => setParam("face", { keepExpression: v === "on" }),
        },
      ];
    case "series":
      return [
        {
          key: "ratio",
          label: "Формат",
          value: p.series.ratio,
          options: list(SERIES_RATIOS),
          set: (ratio) => setParam("series", { ratio: ratio as Params["series"]["ratio"] }),
        },
        {
          key: "subtitles",
          label: "Субтитры",
          value: p.series.subtitles ? "on" : "off",
          options: onOff("Показывать", "Без субтитров"),
          set: (v) => setParam("series", { subtitles: v === "on" }),
        },
      ];
  }
}

/**
 * Параметры на телефоне: видны сразу, каждый открывает свой короткий выбор.
 * Выбор — системный список телефона, поэтому он крупный и привычный.
 */
export function ParamFields() {
  const mode = useStudio((s) => s.mode);
  const params = useStudio((s) => s.params);
  const setParam = useStudio((s) => s.setParam);
  const fields = fieldsOf(mode, params, setParam);
  return (
    <div className="pfields" role="group" aria-label="Параметры">
      {fields.map((f) => {
        const current = f.options.find((o) => o.value === f.value);
        const id = `pf-${mode}-${f.key}`;
        return (
          <label className="pfield" key={f.key} htmlFor={id}>
            <span className="pfield-l">{f.label}</span>
            <b className="pfield-v">{current ? shortModel(current.label) : f.value}</b>
            <Icon name="chev" />
            <select id={id} value={f.value} onChange={(e) => f.set(e.target.value)}>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}
