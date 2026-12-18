import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeLive, toWork } from "@/lib/studio/live";
import { BackendRefusal, backendUrl, toProblem } from "@/server/backend";
import { parseClientFiles } from "@/server/files";
import { assertSameOrigin } from "@/server/input";
import { isMockMode, mockService } from "@/server/mock/store";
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
    expect(
      toLivePhoto(order({ status: "error", result_image: null, comment_from_api: "Timeout on GPU" }))?.note,
    ).toContain("Timeout on GPU");
  });

  it("читает просмотр и референсы заказа", () => {
    const photo = toLivePhoto(
      order({
        is_viewed: false,
        references: [
          { id: 2, image: "https://files.example/ref2.jpg", position: 2 },
          { id: 1, image: "/local/ref1.jpg", ftp_image: "https://ftp.example/ref1.jpg", position: 1 },
        ],
      }),
    );
    expect(photo?.viewed).toBe(false);
    expect(photo?.references).toEqual(["https://ftp.example/ref1.jpg", "https://files.example/ref2.jpg"]);
  });

  it("разбирает хранилище файлов клиента и отсеивает небезопасные", () => {
    const parsed = parseClientFiles({
      keep_days: 6,
      results: [
        {
          id: 10,
          public_url: "https://cdn.example/a.jpg",
          preview_url: "https://cdn.example/a-prev.jpg",
          kind: "photo",
          origin: "source",
          contains_minors: false,
          is_favorite: true,
          width: 800,
          height: 1000,
          created_at: "2026-12-18T10:00:00Z",
        },
        {
          id: 11,
          public_url: "https://cdn.example/b.mp4",
          kind: "video",
          origin: "result",
          created_at: "2026-12-18T10:01:00Z",
        },
        {
          id: 12,
          public_url: "https://cdn.example/c.jpg",
          kind: "photo",
          contains_minors: true,
          created_at: "2026-12-18T10:02:00Z",
        },
      ],
    });
    expect(parsed.keepDays).toBe(6);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]).toMatchObject({ id: 10, favorite: true, width: 800, height: 1000 });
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
    expect(first.finished.map((w) => w.id)).toEqual(["p7"]);
    expect(first.works.find((w) => w.id === "p7")).toMatchObject({ batch: "b", notify: true, fresh: true });
    expect(first.works.find((w) => w.id === "p8")?.fresh).toBeUndefined();
    expect(mergeLive(first.works, [toLivePhoto(order())!]).finished).toEqual([]);
  });
});

describe("встроенные мок-сервисы", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("включается при KADRO_MODE=mock или пустом KADRO_API_URL", () => {
    vi.stubEnv("KADRO_MODE", "mock");
    vi.stubEnv("KADRO_API_URL", "https://api.example/backend/");
    expect(isMockMode()).toBe(true);
    vi.stubEnv("KADRO_MODE", "live");
    expect(isMockMode()).toBe(false);
  });

  it("поддерживает вход, пополнение, генерацию фото и референсы", () => {
    const { access } = mockService.signIn("demo@kadro.test", "kadro-demo-1");
    const before = mockService.account(access);
    expect(before.credits).toBeGreaterThan(0);

    const topped = mockService.topup(access, 100);
    expect(topped.credits).toBe(before.credits + 100);

    const files = mockService.files(access);
    expect(files.items.length).toBeGreaterThan(0);
    const toggled = mockService.toggleFileFavorite(access, files.items[0].id, !files.items[0].favorite);
    expect(toggled.favorite).toBe(!files.items[0].favorite);

    const created = mockService.createPhotos(access, {
      prompt: "Рыжий кот в кофейне",
      ratio: "4:5",
      count: 2,
      referenceIds: [files.items[0].id],
    });
    expect(created.items).toHaveLength(2);
    expect(mockService.account(access).credits).toBe(topped.credits - 4);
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
    expect(code(400, { references: ["File not found."] })).toBe("needs_picture");
    expect(toProblem(new BackendRefusal(400, { references: ["File not found."] })).body.message).toContain(
      "не найден",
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
