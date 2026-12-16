import type { Mode } from "./types";
import type { IconName } from "@/components/ui/Icon";

export interface ModeInfo {
  label: string;
  icon: IconName;
  lead: string;
  promptLabel: string;
  placeholder: string;
  presetsTitle: string;
  own: { title: string; text: string; action: string };
  /** Демо: сколько обещаем в секундах и сколько имитируем в мс. */
  eta: number;
  simMs: number;
}

export const MODE_LIST: Mode[] = ["photo", "video", "face", "series"];

export const MODES: Record<Mode, ModeInfo> = {
  photo: {
    label: "Фото",
    icon: "image",
    lead: "Из текста или по своему снимку. До четырёх вариантов за раз.",
    promptLabel: "Опишите кадр",
    placeholder: "Кто в кадре, где, какой свет. Например: портрет @я в кафе у окна, утренний свет",
    presetsTitle: "Сцены",
    own: { title: "Свой промпт", text: "Опишите кадр своими словами", action: "Написать" },
    eta: 40,
    simMs: 4200,
  },
  video: {
    label: "Видео",
    icon: "video",
    lead: "Из текста или из картинки. 5 или 10 секунд, со звуком.",
    promptLabel: "Что происходит в кадре",
    placeholder:
      "Действие и движение камеры. Например: трамвай поднимается по улице, камера медленно наезжает",
    presetsTitle: "Сцены для видео",
    own: { title: "Свой промпт", text: "Опишите действие и движение камеры", action: "Написать" },
    eta: 80,
    simMs: 6000,
  },
  face: {
    label: "Замена лица",
    icon: "face",
    lead: "Ваше лицо из «Мой образ» — в любой кадр или ролик.",
    promptLabel: "Уточнение, если нужно",
    placeholder: "Например: оставить улыбку, убрать очки",
    presetsTitle: "Шаблоны кадров",
    own: { title: "Своё фото или видео", text: "Загрузите кадр, куда вставить лицо", action: "Загрузить" },
    eta: 50,
    simMs: 4800,
  },
  series: {
    label: "Мини-сериал",
    icon: "film",
    lead: "Персонажи, идея одной фразой — и серия из 3–6 сцен.",
    promptLabel: "",
    placeholder: "Например: @лёша спасает кота с крыши",
    presetsTitle: "Идеи серий",
    own: { title: "Своя идея", text: "Одна фраза — раскадровку соберём сами", action: "Написать" },
    eta: 30,
    simMs: 1700,
  },
};

/** В режиме «Фото» на настоящем сервере нет ни персонажей, ни референсов — не обещаем их. */
export const LIVE_PHOTO = {
  lead: "Из текста. До четырёх вариантов за раз.",
  placeholder: "Кто в кадре, где, какой свет. Например: рыжий кот у витрины, мягкий дневной свет",
};
