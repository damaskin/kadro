import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeLive, toWork } from "@/lib/studio/live";
import { BackendRefusal, backendUrl, toProblem } from "@/server/backend";
import { assertSameOrigin } from "@/server/input";
import { photoPriceFrom, toLivePhoto, type Order } from "@/server/photos";

const order = (patch: Partial<Order> = {}): Order => ({
  id: 7,
  status: "completed",
  prompt: "Рыжий кот",
  width: 1024,
  height: 1280,
  result_image: "https://files.example/7.jpg",
  ftp_result_image: null,
  order_price: "2.50",
  created_at: "2026-12-16T10:00:00Z",
  ...patch,
});

describe("заказ бэкенда → фото студии", () => {
  it("разбирает готовый заказ", () => {
    expect(toLivePhoto(order())).toMatchObject({
      id: 7,
      status: "done",
      apiStatus: "completed",
      ratio: "4:5",
      cost: 2.5,
    });
  });

  it("не обещает готовность без файла и берёт запасной адрес", () => {
    expect(toLivePhoto(order({ result_image: null }))?.status).toBe("running");
    expect(
      toLivePhoto(order({ result_image: "/media/7.jpg", ftp_result_image: "https://ftp.example/7.jpg" }))
        ?.src,
    ).toBe("https://ftp.example/7.jpg");
  });

  it("прячет удалённые, незнакомый статус считает работой в процессе", () => {
    expect(toLivePhoto(order({ status: "deleted" }))).toBeNull();
    expect(toLivePhoto(order({ status: "brand_new" }))?.status).toBe("running");
    expect(toLivePhoto(order({ status: "error_gen", result_image: null }))?.note).toContain("error_gen");
  });

  it("цену читает в любом виде", () => {
    expect(
      [{ flux2_price: "2.00" }, { flux2_price: 3 }, { flux2_price: null }, null].map(photoPriceFrom),
    ).toEqual([2, 3, null, null]);
  });
});

describe("слияние ответа сервера с лентой", () => {
  it("обновляет известные, добавляет новые и сообщает о готовых один раз", () => {
    const queued = toWork(toLivePhoto(order({ status: "pending", result_image: null }))!);
    const started = [{ ...queued, batch: "b", notify: true }];
    const first = mergeLive(started, [toLivePhoto(order())!, toLivePhoto(order({ id: 8 }))!]);
    expect(first.finished.map((w) => w.id)).toEqual([7]);
    expect(first.works.find((w) => w.id === 7)).toMatchObject({ batch: "b", notify: true, fresh: true });
    expect(first.works.find((w) => w.id === 8)?.fresh).toBeUndefined();
    expect(mergeLive(first.works, [toLivePhoto(order())!]).finished).toEqual([]);
  });
});

describe("отказы бэкенда", () => {
  it("превращает в понятные ошибки", () => {
    const code = (status: number, data: unknown) => toProblem(new BackendRefusal(status, data)).body.code;
    const refusal = new BackendRefusal(
      400,
      { references: ["Upload the file first"] },
      "POST api/flux2-orders/",
    );
    expect(toProblem(refusal).body.backend).toBe(
      'POST api/flux2-orders/ → 400: {"references":["Upload the file first"]}',
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(code(400, { detail: "Недостаточно средств" })).toBe("not_enough_credits");
    expect(code(400, { width: ["Мало"] })).toBe("validation");
    expect(code(400, { references: ["Upload the file first, then create the order."] })).toBe(
      "needs_picture",
    );
    expect(code(429, null)).toBe("too_many");
    expect(code(500, "<html>")).toBe("unknown");
  });
});

describe("настройки и защита", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("адрес бэкенда всегда со слешем, пустой — не задан", () => {
    vi.stubEnv("KADRO_API_URL", "https://api.example/backend");
    expect(backendUrl()).toBe("https://api.example/backend/");
    vi.stubEnv("KADRO_API_URL", " ");
    expect(backendUrl()).toBeNull();
  });

  it("изменения принимает только со своих страниц", () => {
    const from = (origin?: string) => () =>
      assertSameOrigin(
        new Request("http://kadro.test/api/session", {
          headers: { host: "kadro.test", ...(origin && { origin }) },
        }),
      );
    expect(from("http://kadro.test")).not.toThrow();
    expect(from("https://evil.example")).toThrow();
    expect(from()).toThrow();
  });
});
