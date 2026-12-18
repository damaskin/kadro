import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Account, ClientFileItem, ClientFiles, LivePhoto, PhotoPage } from "@/lib/api/contract";
import { nearestRatio } from "@/lib/studio/format";
import { PHOTO_SIZE } from "@/lib/studio/params";
import type { Ratio } from "@/lib/studio/types";
import { Problem } from "../problem";

export interface MockUser {
  id: number;
  email: string;
  username: string;
  password: string;
  emailVerified: boolean;
  credits: number;
}

interface MockOrder {
  id: number;
  userId: number;
  prompt: string;
  width: number;
  height: number;
  createdAt: number;
  settled: boolean;
  refunded: boolean;
  viewed: boolean;
  pictureKey: string;
  references: string[];
}

interface MockFile {
  id: number;
  userId: number;
  url: string;
  previewUrl: string | null;
  origin: string;
  favorite: boolean;
  width: number | null;
  height: number | null;
  createdAt: number;
  bytes?: Buffer;
  mime?: string;
}

interface MockState {
  users: MockUser[];
  tokens: Map<string, number>;
  refreshes: Map<string, number>;
  orders: MockOrder[];
  files: MockFile[];
  nextUserId: number;
  nextOrderId: number;
  nextFileId: number;
}

const PHOTO_PRICE = 2;
const PAGE_SIZE = 12;
const STEP_MS = 1400;

const KEYWORD_PICTURES: [RegExp, string][] = [
  [/кот|кошк|борис/i, "catwin"],
  [/собак|пёс|пес/i, "dog"],
  [/кофе|капучино|латте|кружк/i, "coffee"],
  [/кафе|витрин|ресторан/i, "cafe"],
  [/пицц/i, "pizza"],
  [/пирог|выпечк/i, "pie"],
  [/море|санторини|пляж|океан|берег/i, "santorini"],
  [/трамвай|поезд/i, "tram"],
  [/фургон|автобус|дорог|путешеств/i, "van"],
  [/сияни|аврор|север|снег/i, "aurora"],
  [/город|огни|неон|ноч|улиц/i, "citylights"],
  [/дожд|туман|лужа/i, "rain"],
  [/крыш|закат|сумерк/i, "rooftops"],
  [/гор|вершин|холм/i, "summit"],
  [/лодк|каноэ|река|пирс/i, "boat"],
  [/фейерверк|праздник|новый год/i, "fireworks"],
];

const FALLBACK_PICTURES = [
  "cafe",
  "coffee",
  "catwin",
  "santorini",
  "van",
  "citylights",
  "aurora",
  "tram",
  "rooftops",
  "pizza",
];

function pickPictureKey(prompt: string, seed: number): string {
  for (const [pattern, key] of KEYWORD_PICTURES) {
    if (pattern.test(prompt)) return key;
  }
  return FALLBACK_PICTURES[seed % FALLBACK_PICTURES.length];
}

function createInitialState(): MockState {
  const now = Date.now();
  const users: MockUser[] = [
    {
      id: 1,
      email: "demo@kadro.test",
      username: "Демо-студия",
      password: "kadro-demo-1",
      emailVerified: true,
      credits: 120,
    },
    {
      id: 2,
      email: "admin@admin.admin",
      username: "Администратор",
      password: "admin",
      emailVerified: true,
      credits: 250,
    },
  ];

  const seedOrders: Omit<MockOrder, "userId">[] = [
    {
      id: 101,
      prompt: "Рыжий кот сидит на подоконнике уютной кофейни, мягкий утренний свет",
      width: 1024,
      height: 1280,
      createdAt: now - 18 * 60_000,
      settled: true,
      refunded: false,
      viewed: true,
      pictureKey: "catwin",
      references: [],
    },
    {
      id: 102,
      prompt: "Белые домики Санторини на закате, тёплое золото на воде",
      width: 1536,
      height: 864,
      createdAt: now - 2 * 3_600_000,
      settled: true,
      refunded: false,
      viewed: true,
      pictureKey: "santorini",
      references: [],
    },
    {
      id: 103,
      prompt: "Уютное кафе в дождливый вечер, тёплый свет ламп в отражении витрины",
      width: 1024,
      height: 1280,
      createdAt: now - 5 * 3_600_000,
      settled: true,
      refunded: false,
      viewed: false,
      pictureKey: "cafe",
      references: [],
    },
    {
      id: 104,
      prompt: "Северное сияние над заснеженным озером, отражение звёзд",
      width: 1024,
      height: 1024,
      createdAt: now - 26 * 3_600_000,
      settled: true,
      refunded: false,
      viewed: true,
      pictureKey: "aurora",
      references: [],
    },
    {
      id: 105,
      prompt: "Винтажный трамвай поднимается по узкой улице на рассвете",
      width: 864,
      height: 1536,
      createdAt: now - 31 * 3_600_000,
      settled: true,
      refunded: false,
      viewed: true,
      pictureKey: "tram",
      references: [],
    },
  ];

  const orders: MockOrder[] = [
    ...seedOrders.map((o) => ({ ...o, userId: 1 })),
    ...seedOrders.map((o) => ({ ...o, id: o.id + 100, userId: 2 })),
  ];

  const seedFiles: Omit<MockFile, "userId">[] = [
    {
      id: 1,
      url: "/demo/cafe.webp",
      previewUrl: "/demo/cafe.webp",
      origin: "source",
      favorite: true,
      width: 1024,
      height: 1280,
      createdAt: now - 3 * 3_600_000,
    },
    {
      id: 2,
      url: "/demo/catwin.webp",
      previewUrl: "/demo/catwin.webp",
      origin: "source",
      favorite: false,
      width: 1024,
      height: 1280,
      createdAt: now - 9 * 3_600_000,
    },
    {
      id: 3,
      url: "/demo/santorini.webp",
      previewUrl: "/demo/santorini.webp",
      origin: "source",
      favorite: false,
      width: 1536,
      height: 864,
      createdAt: now - 20 * 3_600_000,
    },
    {
      id: 4,
      url: "/demo/van.webp",
      previewUrl: "/demo/van.webp",
      origin: "source",
      favorite: true,
      width: 1280,
      height: 1024,
      createdAt: now - 36 * 3_600_000,
    },
  ];

  const files: MockFile[] = [
    ...seedFiles.map((f) => ({ ...f, userId: 1 })),
    ...seedFiles.map((f) => ({ ...f, id: f.id + 100, userId: 2 })),
  ];

  return {
    users,
    tokens: new Map(),
    refreshes: new Map(),
    orders,
    files,
    nextUserId: 3,
    nextOrderId: 300,
    nextFileId: 300,
  };
}

const globalStore = globalThis as unknown as { __kadroMockState?: MockState };

function db(): MockState {
  globalStore.__kadroMockState ??= createInitialState();
  return globalStore.__kadroMockState;
}

export function isMockMode(): boolean {
  const mode = process.env.KADRO_MODE?.trim().toLowerCase();
  if (mode === "mock") return true;
  if (mode === "live") return false;
  return !process.env.KADRO_API_URL?.trim();
}

function issueTokens(userId: number) {
  const state = db();
  const suffix = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const access = `mock-at-${userId}-${suffix()}`;
  const refresh = `mock-rt-${userId}-${suffix()}`;
  state.tokens.set(access, userId);
  state.refreshes.set(refresh, userId);
  return { access, refresh };
}

function userFromToken(token: string): MockUser {
  const state = db();
  const userId = state.tokens.get(token);
  const user = userId ? state.users.find((u) => u.id === userId) : undefined;
  if (!user) throw new Problem("unauthorized", "Сессия закончилась. Войдите ещё раз.");
  return user;
}

function orderToLive(order: MockOrder, user: MockUser): LivePhoto {
  let status: LivePhoto["status"] = "done";
  let apiStatus = "completed";
  let stage = "Готово";

  if (!order.settled) {
    const step = Math.floor((Date.now() - order.createdAt) / STEP_MS);
    if (step < 1) {
      status = "queued";
      apiStatus = "pending";
      stage = "В очереди";
    } else if (step < 2) {
      status = "running";
      apiStatus = "need_convert";
      stage = "Создаём кадр";
    } else if (/ошибка/i.test(order.prompt)) {
      status = "failed";
      apiStatus = "error_gen";
      stage = "Не вышло";
      order.settled = true;
      if (!order.refunded) {
        order.refunded = true;
        user.credits += PHOTO_PRICE;
      }
    } else {
      order.settled = true;
    }
  }

  return {
    id: order.id,
    status,
    apiStatus,
    stage,
    prompt: order.prompt,
    ratio: nearestRatio(order.width, order.height),
    size: [order.width, order.height],
    src: status === "done" ? `/demo/${order.pictureKey}.webp` : null,
    cost: PHOTO_PRICE,
    createdAt: order.createdAt,
    viewed: order.viewed,
    references: order.references,
    ...(status === "failed" ? { note: "Демо-ошибка генерации. Кредиты возвращены на баланс." } : {}),
  };
}

function fileToDto(file: MockFile): ClientFileItem {
  return {
    id: file.id,
    url: file.url,
    previewUrl: file.previewUrl,
    origin: file.origin,
    favorite: file.favorite,
    width: file.width,
    height: file.height,
    createdAt: file.createdAt,
  };
}

export const mockService = {
  signIn(email: string, password: string) {
    const clean = email.trim().toLowerCase();
    const user = db().users.find((u) => u.email.toLowerCase() === clean && u.password === password);
    if (!user) throw new Problem("bad_credentials", "Почта или пароль не подошли.");
    return issueTokens(user.id);
  },

  refresh(refreshToken: string) {
    const state = db();
    const userId = state.refreshes.get(refreshToken);
    if (!userId) return null;
    state.refreshes.delete(refreshToken);
    return issueTokens(userId);
  },

  signOut(token?: string) {
    if (!token) return;
    db().tokens.delete(token);
  },

  register(email: string, password: string) {
    const state = db();
    const clean = email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === clean)) {
      throw new Problem("validation", "Такой аккаунт уже есть.", {
        email: "Эта почта уже занята. Войдите или восстановите пароль.",
      });
    }
    const id = state.nextUserId++;
    const username = clean.split("@")[0] || "Пользователь";
    const user: MockUser = {
      id,
      email: clean,
      username,
      password,
      emailVerified: true,
      credits: 50,
    };
    state.users.push(user);
    return issueTokens(id);
  },

  account(token: string): Account {
    const user = userFromToken(token);
    const activeCount = db()
      .orders.filter((o) => o.userId === user.id && !o.settled)
      .filter((o) => orderToLive(o, user).status !== "done").length;
    return {
      email: user.email,
      username: user.username,
      emailVerified: user.emailVerified,
      credits: user.credits,
      frozenCredits: activeCount * PHOTO_PRICE,
      photoPrice: PHOTO_PRICE,
    };
  },

  topup(token: string, amount: number): Account {
    const user = userFromToken(token);
    user.credits += amount;
    return this.account(token);
  },

  changePassword(token: string, currentPassword: string, newPassword: string) {
    const user = userFromToken(token);
    if (user.password !== currentPassword) {
      throw new Problem("validation", "Текущий пароль не подошёл.", {
        current_password: "Неверный текущий пароль.",
      });
    }
    user.password = newPassword;
  },

  photos(token: string, page: number): PhotoPage {
    const user = userFromToken(token);
    const all = db()
      .orders.filter((o) => o.userId === user.id)
      .sort((a, b) => b.createdAt - a.createdAt);
    const from = (page - 1) * PAGE_SIZE;
    const slice = all.slice(from, from + PAGE_SIZE).map((o) => orderToLive(o, user));
    return {
      items: slice,
      total: all.length,
      nextPage: all.length > from + PAGE_SIZE ? page + 1 : null,
    };
  },

  createPhotos(
    token: string,
    input: { prompt: string; ratio: Ratio; count: number; referenceIds?: number[] },
  ) {
    const user = userFromToken(token);
    const state = db();
    const [width, height] = PHOTO_SIZE[input.ratio];
    const references = (input.referenceIds ?? [])
      .map((id) => state.files.find((f) => f.id === id && f.userId === user.id)?.url)
      .filter((url): url is string => Boolean(url));

    const items: LivePhoto[] = [];
    for (let i = 0; i < input.count; i++) {
      if (user.credits < PHOTO_PRICE) {
        if (!items.length) throw new Problem("not_enough_credits", "Не хватает кредитов.");
        return {
          items,
          error: { code: "not_enough_credits" as const, message: "Не хватает кредитов на все варианты." },
        };
      }
      user.credits -= PHOTO_PRICE;
      const id = state.nextOrderId++;
      const order: MockOrder = {
        id,
        userId: user.id,
        prompt: input.prompt,
        width,
        height,
        createdAt: Date.now() + i,
        settled: false,
        refunded: false,
        viewed: false,
        pictureKey: pickPictureKey(input.prompt, id + i),
        references,
      };
      state.orders.unshift(order);
      items.push(orderToLive(order, user));
    }
    return { items };
  },

  deletePhoto(token: string, id: number) {
    const user = userFromToken(token);
    const list = db().orders;
    const idx = list.findIndex((o) => o.id === id && o.userId === user.id);
    if (idx < 0) throw new Problem("not_found", "Такой работы нет.");
    list.splice(idx, 1);
  },

  markPhotoViewed(token: string, id: number) {
    const user = userFromToken(token);
    const order = db().orders.find((o) => o.id === id && o.userId === user.id);
    if (order) order.viewed = true;
  },

  async photoBytes(token: string, id: number): Promise<{ bytes: Buffer; type: string; ext: string }> {
    const user = userFromToken(token);
    const order = db().orders.find((o) => o.id === id && o.userId === user.id);
    if (!order) throw new Problem("not_found", "Такой работы нет.");
    const live = orderToLive(order, user);
    if (live.status !== "done") throw new Problem("not_found", "Файл ещё не готов.");
    const filePath = path.join(process.cwd(), "public", "demo", `${order.pictureKey}.webp`);
    const bytes = await readFile(filePath);
    return { bytes, type: "image/webp", ext: "webp" };
  },

  files(token: string): ClientFiles {
    const user = userFromToken(token);
    const items = db()
      .files.filter((f) => f.userId === user.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(fileToDto);
    return { keepDays: 30, items };
  },

  async uploadFile(token: string, file: File): Promise<ClientFileItem> {
    const user = userFromToken(token);
    const state = db();
    const id = state.nextFileId++;
    const bytes = Buffer.from(await file.arrayBuffer());
    const url = `/api/files/${id}/raw`;
    const item: MockFile = {
      id,
      userId: user.id,
      url,
      previewUrl: url,
      origin: "source",
      favorite: false,
      width: null,
      height: null,
      createdAt: Date.now(),
      bytes,
      mime: file.type || "image/jpeg",
    };
    state.files.unshift(item);
    return fileToDto(item);
  },

  fileRaw(token: string, id: number): { bytes: Buffer; mime: string } {
    const user = userFromToken(token);
    const file = db().files.find((f) => f.id === id && f.userId === user.id);
    if (!file?.bytes) throw new Problem("not_found", "Файл не найден.");
    return { bytes: file.bytes, mime: file.mime ?? "image/jpeg" };
  },

  deleteFile(token: string, id: number) {
    const user = userFromToken(token);
    const list = db().files;
    const idx = list.findIndex((f) => f.id === id && f.userId === user.id);
    if (idx < 0) throw new Problem("not_found", "Такого файла нет.");
    list.splice(idx, 1);
  },

  toggleFileFavorite(token: string, id: number, favorite: boolean): ClientFileItem {
    const user = userFromToken(token);
    const file = db().files.find((f) => f.id === id && f.userId === user.id);
    if (!file) throw new Problem("not_found", "Такого файла нет.");
    file.favorite = favorite;
    return fileToDto(file);
  },
};
