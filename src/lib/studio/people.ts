/**
 * Герои демо-режима. Настоящие персонажи придут с бэкенда вместе с подтверждённым
 * согласием — до этого замена лица и сериалы работают только на этих рисованных героях.
 */
export type AvatarKind = "me" | "lesha" | "boris" | "vera";

export interface Person {
  key: string;
  name: string;
  short: string;
  note: string;
  avatar: AvatarKind;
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

const byKey = new Map(PEOPLE.map((p) => [p.key, p]));

export const personOf = (key: string) => byKey.get(key.toLowerCase());

/** Замена лица — только с согласием. Одно место, где это решается. */
export const facePeople = () => PEOPLE.filter((p) => p.consent);

export const seriesPeople = () => PEOPLE.filter((p) => p.key !== "я");
