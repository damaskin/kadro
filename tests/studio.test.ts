import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isBlockedPrompt } from "@/lib/moderation";
import { demoWorks } from "@/lib/studio/demo-works";
import { advance, applyBuild } from "@/lib/studio/engine";
import { etaText, nearestRatio, plural, timecode, whenText } from "@/lib/studio/format";
import { insertMention, mentionAt, peopleIn, plainText, tokenize } from "@/lib/studio/mentions";
import { DEFAULT_PARAMS } from "@/lib/studio/params";
import { facePeople } from "@/lib/studio/people";
import { PRESETS } from "@/lib/studio/presets";
import { demoPrice, seriesPrice } from "@/lib/studio/pricing";
import { addScene, editScene, nextEpisode, pictureFor, SERIES, storyboard } from "@/lib/studio/series";
import type { Work } from "@/lib/studio/types";

let n = 0;
const id = () => `s${++n}`;
const board = (count = 4) => storyboard("courier", SERIES.courier.idea, count, id);

describe("форматирование", () => {
  it("склоняет числительные", () => {
    const works = (x: number) => plural(x, "работа", "работы", "работ");
    expect([1, 2, 5, 11, 12, 21, 22, 111].map(works)).toEqual([
      "работа",
      "работы",
      "работ",
      "работ",
      "работ",
      "работа",
      "работы",
      "работ",
    ]);
  });

  it("узнаёт формат по размерам", () => {
    expect(nearestRatio(864, 1536)).toBe("9:16");
    expect(nearestRatio(1024, 1280)).toBe("4:5");
    expect(nearestRatio(4000, 3000)).toBe("1:1");
  });

  it("показывает время и остаток", () => {
    expect(timecode(6.5)).toBe("00:00:06:12");
    expect(etaText(80)).toBe("~1 мин 20 с");
    const now = new Date(2026, 11, 16, 12, 0).getTime();
    expect(whenText(new Date(2026, 11, 15, 23, 59).getTime(), now)).toBe("Вчера, 23:59");
  });
});

describe("персонажи в промпте", () => {
  it("выделяет только известных", () => {
    expect(tokenize("кот @борис и почта a@b.ru").filter((t) => t.person)).toHaveLength(1);
    expect(plainText("@лёша и @вера")).toBe("Лёша и Вера");
    expect(peopleIn("@борис @Борис @лёша").map((p) => p.key)).toEqual(["борис", "лёша"]);
  });

  it("подсказывает у курсора и вставляет с пробелом", () => {
    const text = "Портрет @л у окна";
    const found = mentionAt(text, 10);
    expect(found?.matches[0].key).toBe("лёша");
    expect(insertMention(text, found!.start, 10, "лёша").value).toBe("Портрет @лёша  у окна");
    expect(mentionAt(text, 12)).toBeNull();
  });

  it("в замену лица пускает только с согласием", () => {
    expect(facePeople().every((p) => p.consent)).toBe(true);
    expect(facePeople().map((p) => p.key)).not.toContain("борис");
  });
});

describe("цены демо", () => {
  it("считает режимы как в концепте", () => {
    const ctx = { scenes: board(), target: null };
    expect(demoPrice("photo", DEFAULT_PARAMS, ctx)).toBe(12);
    expect(demoPrice("face", DEFAULT_PARAMS, ctx)).toBe(8);
    expect(demoPrice("series", DEFAULT_PARAMS, ctx)).toBe(12);
  });

  it("за сцены в нужном качестве второй раз не берёт", () => {
    const scenes = board().map((s, i) => ({ ...s, state: i ? ("draft" as const) : ("final" as const) }));
    expect(seriesPrice(scenes, "draft")).toBe(0);
    expect(seriesPrice(scenes, "final")).toBe(45);
  });
});

describe("раскадровка", () => {
  it("держит от 3 до 6 сцен и сохраняет финал", () => {
    expect(board(1)).toHaveLength(3);
    const full = [1, 2, 3].reduce((s) => addScene(s, "courier", SERIES.courier.idea, id), board(4));
    expect(full).toHaveLength(6);
    expect(full.at(-1)?.text).toBe(board(4).at(-1)?.text);
    expect(new Set(full.map((s) => s.text)).size).toBe(6);
  });

  it("правка возвращает в эскиз только изменённую сцену", () => {
    const scene = { ...board()[0], state: "final" as const };
    expect(editScene(scene, scene.text)).toBe(scene);
    expect(editScene(scene, "  ")).toBe(scene);
    expect(editScene(scene, "Лодка на озере")).toMatchObject({ state: "sketch", picture: "canoe" });
  });

  it("после своей идеи продолжает с теми же героями", () => {
    expect(nextEpisode("custom", "@вера печёт торт").idea).toBe("@вера — что дальше?");
    expect(nextEpisode("courier", "").key).toBe("roofs");
  });
});

describe("демо-движок", () => {
  const start = (): Work => ({
    ...demoWorks(0).find((w) => w.mode === "photo")!,
    status: "queued",
    progress: 0,
    sim: { wait: 100, total: 1000, eta: 40 },
  });

  it("проводит работу от очереди до готовности и сообщает один раз", () => {
    let works = [start()];
    works = advance(works, 150).works;
    expect(works[0].status).toBe("running");
    works = advance(works, 500).works;
    expect(works[0].progress).toBe(50);
    const last = advance(works, 600);
    expect(last.finished).toHaveLength(1);
    expect(last.works[0]).toMatchObject({ status: "done", fresh: true });
    expect(advance(last.works, 100)).toMatchObject({ finished: [], active: false });
  });

  it("снимает сцены по очереди и не трогает готовые", () => {
    const scenes = board().map((s, i) => (i === 0 ? { ...s, state: "final" as const } : s));
    const half = applyBuild(scenes, [1, 2, 3], 45, "draft");
    expect(half.map((s) => s.state)).toEqual(["final", "draft", "sketch", "sketch"]);
    expect(half[2].progress).toBeCloseTo(50);
    expect(applyBuild(half, [1, 2, 3], 100, "draft").map((s) => s.state)).toEqual([
      "final",
      "draft",
      "draft",
      "draft",
    ]);
  });
});

describe("фильтр промптов", () => {
  it.each([
    "обнажённая девушка",
    "голый мужчина на пляже",
    "nude portrait",
    "Раздень её",
    "эротическая сцена",
  ])("останавливает: %s", (text) => expect(isBlockedPrompt(text)).toBe(true));
  it.each([
    "Голубой фургон у моря",
    "Голова статуи, голограмма",
    "Секунда до старта, секретный агент",
    "Раздевалка хоккейной команды",
    "Middlesex county, autumn",
  ])("пропускает: %s", (text) => expect(isBlockedPrompt(text)).toBe(false));
});

describe("демо-картинки", () => {
  const exists = (key: string) => existsSync(`public/demo/${key}.webp`);

  it("есть на диске для всех сцен, работ и шаблонов", () => {
    const keys = [
      ...Object.values(PRESETS).flatMap((list) => list.map((p) => p.picture)),
      ...Object.values(SERIES).flatMap((s) => s.scenes.map(([, picture]) => picture)),
      ...demoWorks(0).flatMap((w) => (w.picture.kind === "demo" ? [w.picture.key] : [])),
      ...["кот", "кофе", "кафе", "трамвай", "озеро", "закат", "горы", "сияние", "крыша", "ночь", "город"].map(
        pictureFor,
      ),
      ...["собака", "курьер", "море", "руль", "торт", "туфли", "часы", "телефон", "без слов", "xyz", "?"].map(
        pictureFor,
      ),
    ];
    expect([...new Set(keys)].filter((k) => !exists(k))).toEqual([]);
  });

  it("сцены проходят наш же фильтр", () => {
    const prompts = Object.values(PRESETS).flatMap((list) => list.flatMap((p) => [p.prompt, p.livePrompt]));
    expect(prompts.filter((p) => p && isBlockedPrompt(p))).toEqual([]);
  });
});
