/**
 * Персонажи и «Мой образ». Включают базовых героев студии и пользовательских персонажей,
 * созданных в диалогах «Мой образ» и «Новый персонаж».
 */
export type AvatarKind = "me" | "lesha" | "boris" | "vera" | "custom";

export interface Person {
  key: string;
  name: string;
  short: string;
  note: string;
  avatar: AvatarKind;
  /** Своё загруженное фото персонажа / образа (data URL или локальный путь). */
  photo?: string | null;
  /** Лицо подтверждено или согласие получено: можно брать в замену лица. */
  consent: boolean;
}

export const PEOPLE: Person[] = [
  { key: "я", name: "Мой образ", short: "Я", note: "селфи подтверждено", avatar: "me", consent: true },
  {
    key: "лёша",
    name: "Курьер Лёша",
    short: "Лёша",
    note: "персонаж, согласие есть",
    avatar: "lesha",
    consent: true,
  },
  { key: "борис", name: "Кот Борис", short: "Борис", note: "персонаж", avatar: "boris", consent: false },
  {
    key: "вера",
    name: "Бабушка Вера",
    short: "Вера",
    note: "персонаж, согласие есть",
    avatar: "vera",
    consent: true,
  },
];

let activePeople: Person[] = PEOPLE;

/** Синхронизирует живой реестр персонажей со стором студии для @упоминаний. */
export function setActivePeople(list: Person[]) {
  activePeople = list;
}

export const getActivePeople = () => activePeople;

export const personOf = (key: string, roster: Person[] = activePeople) => {
  const lower = key.toLowerCase();
  return roster.find((p) => p.key.toLowerCase() === lower);
};

/** Замена лица — только с согласием. Одно место, где это решается. */
export const facePeople = (roster: Person[] = activePeople) => roster.filter((p) => p.consent);

export const seriesPeople = (roster: Person[] = activePeople) => roster.filter((p) => p.key !== "я");
