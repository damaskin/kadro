import { describe, expect, it } from "vitest";
import { isBlockedPrompt } from "@/lib/moderation";
import { nearestRatio, plural, whenText } from "@/lib/studio/format";
import { feedOf } from "@/lib/studio/live";
import { PHOTO_SIZE } from "@/lib/studio/params";
import type { Work } from "@/lib/studio/types";

describe("форматирование", () => {
  it("склоняет числительные", () => {
    const orders = (x: number) => plural(x, "заказ", "заказа", "заказов");
    expect([1, 2, 5, 11, 12, 21, 22, 111].map(orders)).toEqual([
      "заказ",
      "заказа",
      "заказов",
      "заказов",
      "заказов",
      "заказ",
      "заказа",
      "заказов",
    ]);
  });

  it("узнаёт формат по размерам", () => {
    expect(nearestRatio(864, 1536)).toBe("9:16");
    expect(nearestRatio(1024, 1280)).toBe("4:5");
    expect(nearestRatio(4000, 3000)).toBe("1:1");
  });

  it("показывает время", () => {
    const now = new Date(2026, 11, 16, 12, 0).getTime();
    expect(whenText(new Date(2026, 11, 16, 9, 5).getTime(), now)).toBe("Сегодня, 09:05");
    expect(whenText(new Date(2026, 11, 15, 23, 59).getTime(), now)).toBe("Вчера, 23:59");
  });
});

describe("размеры для API", () => {
  it("укладываются в пределы бэкенда и сохраняют формат", () => {
    for (const [ratio, [w, h]] of Object.entries(PHOTO_SIZE)) {
      for (const side of [w, h]) {
        expect(side).toBeGreaterThanOrEqual(600);
        expect(side).toBeLessThanOrEqual(1600);
        expect(side % 32).toBe(0);
      }
      expect(nearestRatio(w, h)).toBe(ratio);
    }
  });
});

describe("лента", () => {
  const work = (id: number, createdAt: number): Work => ({
    id,
    status: "done",
    apiStatus: "completed",
    stage: "Готово",
    prompt: "Кот",
    ratio: "1:1",
    size: null,
    src: null,
    cost: null,
    createdAt,
  });

  it("показывает сегодняшние, а если их нет — последние", () => {
    const now = Date.now();
    const old = Array.from({ length: 10 }, (_, i) => work(i, now - (i + 2) * 86_400_000));
    expect(feedOf([work(99, now), ...old])).toMatchObject({ today: true, items: [{ id: 99 }] });
    expect(feedOf(old)).toMatchObject({ today: false });
    expect(feedOf(old).items).toHaveLength(8);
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
