import { insertAt } from "./list";
import { peopleIn, plainText } from "./mentions";
import type { Scene } from "./types";

/** Длительность одной сцены, секунды. */
export const SCENE_SECONDS = 6;
export const MIN_SCENES = 3;
export const MAX_SCENES = 6;

export type SeriesKey = "courier" | "roofs" | "cat" | "blog" | "van" | "night";
export type TemplateKey = SeriesKey | "custom";

interface Template {
  idea: string;
  title: string;
  /** [текст сцены, демо-картинка] */
  scenes: [string, string][];
}

export const SERIES: Record<SeriesKey, Template> = {
  courier: {
    idea: "@лёша развозит пиццу и в грозу спасает @борис с крыши",
    title: "Гроза над Садовой",
    scenes: [
      ["@лёша забирает пять пицц, над городом собирается гроза", "pizza"],
      ["Ливень. @лёша мчит на велосипеде по пустой улице", "rain"],
      ["На краю крыши дрожит мокрый @борис", "catroof"],
      ["@лёша лезет по пожарной лестнице, термосумка вместо плаща", "fireescape"],
      ["Пицца горячая, кот спасён, соседи хлопают из окон", "windows"],
      ["Утро. @борис ждёт @лёша у подъезда — с новым заказом", "catdoor"],
    ],
  },
  roofs: {
    idea: "@лёша и @борис открывают доставку по крышам",
    title: "Доставка по крышам",
    scenes: [
      ["@борис показывает @лёша тайную тропу по крышам", "rooftops"],
      ["Первый заказ: ягодный торт для @вера на девятый этаж", "pie2"],
      ["Ветер срывает коробку — @борис ловит её в прыжке", "catjump"],
      ["@вера открывает окно и не верит глазам", "openwin"],
      ["Чай на балконе втроём, город в огнях", "citylights"],
      ["На крыше напротив кто-то машет фонариком", "dusk"],
    ],
  },
  cat: {
    idea: "@борис объявляет войну новому пылесосу, а @вера пытается их помирить",
    title: "Кот против пылесоса",
    scenes: [
      ["В прихожей коробка. @борис подозревает неладное", "catbox"],
      ["Пылесос оживает — @борис взлетает на шкаф", "catshelf"],
      ["@вера читает пылесосу лекцию о вежливости", "vacuum"],
      ["Ночная засада: @борис крадётся по коридору", "catnight"],
      ["Перемирие: кот катается на пылесосе", "catvac"],
      ["Утром приходит вторая коробка — побольше", "catbox2"],
    ],
  },
  blog: {
    idea: "@вера заводит кулинарный блог, а @борис ворует главный пирог",
    title: "Бабушка в эфире",
    scenes: [
      ["@вера впервые включает камеру и машет зрителям", "vlog"],
      ["Ягодный пирог почти готов, чат в восторге", "pie"],
      ["@борис незаметно подбирается к столу", "cattable"],
      ["Пирога нет, а в эфире триста зрителей", "phone2"],
      ["@вера пишет новый рецепт: «Пирог для кота»", "recipe"],
      ["Миллион просмотров и новый подписчик — @лёша", "phone"],
    ],
  },
  van: {
    idea: "@лёша и @вера едут к морю на старом фургоне, и он ломается в самом красивом месте",
    title: "Фургон к морю",
    scenes: [
      ["Старый фургон, чемоданы на крыше, @вера за картой", "vanroof"],
      ["Дорога через холмы, по радио старый шлягер", "hillroad"],
      ["Из-под капота идёт пар. Остановка", "hood"],
      ["Вид, ради которого стоило сломаться", "seaview"],
      ["Чинят фургон до заката", "vanrear"],
      ["Ночью над водой — северное сияние", "auroralake"],
    ],
  },
  night: {
    idea: "@лёша везёт последний заказ года на другой берег реки",
    title: "Последний заказ года",
    scenes: [
      ["31 декабря, 23:20. У @лёша остался один заказ", "newyear"],
      ["Мост закрыт, город в огнях", "bridge"],
      ["@борис знает короткую дорогу через дворы", "catyard"],
      ["Лодка, фонарик и коробка на коленях", "boat"],
      ["Звонок в дверь ровно в полночь", "door"],
      ["Салют над рекой, @лёша наконец-то ест мандарин", "fireworks"],
    ],
  },
};

/** Что идёт следующей серией у сюжетных шаблонов. */
const NEXT: Partial<Record<TemplateKey, SeriesKey>> = { courier: "roofs", roofs: "night" };

const FALLBACK = ["rain", "seaview", "hillroad", "summit", "citylights", "canoe"];

const KEYWORDS: [RegExp, string][] = [
  [/кот|кош|борис/i, "ginger"],
  [/кофе|капучино|кофейн/i, "coffee"],
  [/кафе/i, "cafe"],
  [/трамва/i, "tram"],
  [/фургон|60-х|ретро/i, "van"],
  [/озер|каноэ|лодк/i, "canoe"],
  [/закат|пирс/i, "pier"],
  [/гор[аыу]|вершин/i, "summit"],
  [/сияни|космос|астронавт|звёзд|звезд/i, "aurora"],
  [/крыш/i, "rooftops"],
  [/ноч/i, "nightriver"],
  [/город|небоскр/i, "cityfog"],
  [/собак|пёс|пес|щен/i, "dog"],
  [/курьер|доставк|посылк|пицц/i, "pizza"],
  [/море|санторин|отпуск/i, "santorini"],
  [/машин|руль/i, "wheel"],
  [/ягод|десерт|малин|пирог|торт/i, "pie"],
  [/туфл|обув|мода/i, "shoes"],
  [/предмет|часы|гаджет/i, "flatlay"],
  [/телефон|сторис/i, "phone"],
];

/** Демо: подбирает картинку под текст. Один и тот же текст даёт одну и ту же картинку. */
export function pictureFor(text: string): string {
  for (const [re, key] of KEYWORDS) if (re.test(text)) return key;
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0;
  return FALLBACK[hash % FALLBACK.length];
}

export function templateOf(idea: string): TemplateKey {
  const found = (Object.keys(SERIES) as SeriesKey[]).find((k) => SERIES[k].idea === idea.trim());
  return found ?? "custom";
}

function scriptOf(key: TemplateKey, idea: string): [string, string][] {
  if (key !== "custom") return SERIES[key].scenes;
  const [first, second] = peopleIn(idea);
  const hero = first ? `@${first.key}` : "Герой";
  const other = second ? `@${second.key}` : "случайный прохожий";
  const short = idea.replace(/\s+/g, " ").trim().slice(0, 70) || "герои знакомятся со зрителем";
  return [
    [`Завязка: ${short}`, pictureFor(idea)],
    [`${hero} натыкается на первую помеху`, FALLBACK[0]],
    [`Неожиданно вмешивается ${other}`, "ginger"],
    ["Самый напряжённый момент, крупные планы", "nightriver"],
    ["Всё получилось, но не так, как планировали", "windows"],
    ["Финал и намёк на следующую серию", "aurora"],
  ];
}

const sketch = (id: string, [text, picture]: [string, string]): Scene => ({
  id,
  text,
  picture,
  state: "sketch",
  progress: null,
});

/** Раскадровка на `count` сцен: завязка и развязка остаются, середина сжимается. */
export function storyboard(key: TemplateKey, idea: string, count: number, newId: () => string): Scene[] {
  const script = scriptOf(key, idea);
  const n = Math.min(MAX_SCENES, Math.max(MIN_SCENES, count));
  return [...script.slice(0, n - 1), script[script.length - 1]].map((s) => sketch(newId(), s));
}

export const titleOf = (key: TemplateKey, idea: string) =>
  key === "custom" ? plainText(idea).replace(/\s+/g, " ").trim().slice(0, 40) : SERIES[key].title;

/** Новая сцена встаёт перед финалом. */
export function addScene(scenes: Scene[], key: TemplateKey, idea: string, newId: () => string): Scene[] {
  if (scenes.length >= MAX_SCENES) return scenes;
  const used = new Set(scenes.map((s) => s.text));
  const next = scriptOf(key, idea).find(([text]) => !used.has(text)) ?? [
    "Новая сцена: опишите, что происходит",
    FALLBACK[scenes.length % FALLBACK.length],
  ];
  return insertAt(scenes, scenes.length - 1, sketch(newId(), next as [string, string]));
}

/** Изменённая сцена снова становится эскизом — переснимать нужно только её. */
export function editScene(scene: Scene, text: string): Scene {
  const value = text.trim();
  if (!value || value === scene.text) return scene;
  return { ...scene, text: value, picture: pictureFor(value), state: "sketch", progress: null };
}

export function nextEpisode(
  key: TemplateKey,
  idea: string,
): { key: TemplateKey; idea: string; title: string } {
  const next = NEXT[key];
  if (next) return { key: next, idea: SERIES[next].idea, title: SERIES[next].title };
  const cast = peopleIn(idea)
    .slice(0, 2)
    .map((p) => `@${p.key}`);
  const nextIdea = `${(cast.length ? cast : ["@лёша"]).join(" и ")} — что дальше?`;
  return { key: "custom", idea: nextIdea, title: titleOf("custom", nextIdea) };
}
