import type {
  Account,
  ApiProblem,
  ClientFileItem,
  ClientFiles,
  CreatedPhotos,
  CreatePhotos,
  LivePhoto,
  PhotoPage,
} from "./contract";
import { BLOCKED_PROMPT, isBlockedPrompt } from "@/lib/moderation";
import { assetUrl } from "@/lib/navigation";
import { nearestRatio } from "@/lib/studio/format";
import { PHOTO_SIZE } from "@/lib/studio/params";

interface MockUser {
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
}

interface StoredState {
  sessionUserId: number | null;
  users: MockUser[];
  orders: MockOrder[];
  files: MockFile[];
  nextUserId: number;
  nextOrderId: number;
  nextFileId: number;
}

const STORAGE_KEY = "kadro.mock.v1";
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

function initialState(): StoredState {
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
  const baseOrders: Omit<MockOrder, "userId">[] = [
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
  const baseFiles: Omit<MockFile, "userId">[] = [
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
  return {
    sessionUserId: null,
    users,
    orders: [
      ...baseOrders.map((o) => ({ ...o, userId: 1 })),
      ...baseOrders.map((o) => ({ ...o, id: o.id + 100, userId: 2 })),
    ],
    files: [
      ...baseFiles.map((f) => ({ ...f, userId: 1 })),
      ...baseFiles.map((f) => ({ ...f, id: f.id + 100, userId: 2 })),
    ],
    nextUserId: 3,
    nextOrderId: 300,
    nextFileId: 300,
  };
}

let memoryState: StoredState | null = null;

function load(): StoredState {
  if (memoryState) return memoryState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredState;
      if (Array.isArray(parsed.users) && Array.isArray(parsed.orders)) {
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    /* ignore */
  }
  memoryState = initialState();
  return memoryState;
}

function save(state: StoredState) {
  memoryState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota exceeded when storing large data URLs — keep in memory */
  }
}

function fail(problem: ApiProblem): never {
  throw problem;
}

function requireUser(state: StoredState): MockUser {
  const user = state.sessionUserId ? state.users.find((u) => u.id === state.sessionUserId) : undefined;
  if (!user) fail({ code: "unauthorized", message: "Сессия закончилась. Войдите ещё раз." });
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
    src: status === "done" ? assetUrl(`/demo/${order.pictureKey}.webp`) : null,
    cost: PHOTO_PRICE,
    createdAt: order.createdAt,
    viewed: order.viewed,
    references: order.references,
    ...(status === "failed" ? { note: "Демо-ошибка генерации. Кредиты возвращены на баланс." } : {}),
  };
}

function fileToDto(file: MockFile): ClientFileItem {
  const url = file.url.startsWith("data:") ? file.url : assetUrl(file.url);
  const previewUrl = file.previewUrl
    ? file.previewUrl.startsWith("data:")
      ? file.previewUrl
      : assetUrl(file.previewUrl)
    : null;
  return {
    id: file.id,
    url,
    previewUrl,
    origin: file.origin,
    favorite: file.favorite,
    width: file.width,
    height: file.height,
    createdAt: file.createdAt,
  };
}

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read error"));
    reader.readAsDataURL(file);
  });
}

export const browserMock = {
  hasSession(): boolean {
    if (typeof window === "undefined") return false;
    const state = load();
    return Boolean(state.sessionUserId && state.users.some((u) => u.id === state.sessionUserId));
  },

  async signIn(email: string, password: string): Promise<void> {
    const state = load();
    const clean = email.trim().toLowerCase();
    const user = state.users.find((u) => u.email.toLowerCase() === clean && u.password === password);
    if (!user) fail({ code: "bad_credentials", message: "Почта или пароль не подошли." });
    state.sessionUserId = user.id;
    save(state);
  },

  async signOut(): Promise<void> {
    const state = load();
    state.sessionUserId = null;
    save(state);
  },

  async register(email: string, password: string): Promise<{ signedIn: boolean }> {
    const state = load();
    const clean = email.trim().toLowerCase();
    if (state.users.some((u) => u.email.toLowerCase() === clean)) {
      fail({
        code: "validation",
        message: "Такой аккаунт уже есть.",
        fields: { email: "Эта почта уже занята. Войдите или восстановите пароль." },
      });
    }
    const id = state.nextUserId++;
    state.users.push({
      id,
      email: clean,
      username: clean.split("@")[0] || "Пользователь",
      password,
      emailVerified: true,
      credits: 50,
    });
    state.sessionUserId = id;
    save(state);
    return { signedIn: true };
  },

  async recover(): Promise<void> {},
  async confirmRecover(): Promise<void> {},
  async activate(): Promise<void> {},

  async account(): Promise<Account> {
    const state = load();
    const user = requireUser(state);
    const activeCount = state.orders
      .filter((o) => o.userId === user.id && !o.settled)
      .filter((o) => orderToLive(o, user).status !== "done").length;
    save(state);
    return {
      email: user.email,
      username: user.username,
      emailVerified: user.emailVerified,
      credits: user.credits,
      frozenCredits: activeCount * PHOTO_PRICE,
      photoPrice: PHOTO_PRICE,
    };
  },

  async topup(amount: number): Promise<Account> {
    const state = load();
    const user = requireUser(state);
    user.credits += amount;
    save(state);
    return this.account();
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const state = load();
    const user = requireUser(state);
    if (user.password !== currentPassword) {
      fail({
        code: "validation",
        message: "Текущий пароль не подошёл.",
        fields: { current_password: "Неверный текущий пароль." },
      });
    }
    user.password = newPassword;
    save(state);
  },

  async photos(page: number): Promise<PhotoPage> {
    const state = load();
    const user = requireUser(state);
    const all = state.orders.filter((o) => o.userId === user.id).sort((a, b) => b.createdAt - a.createdAt);
    const from = (page - 1) * PAGE_SIZE;
    const items = all.slice(from, from + PAGE_SIZE).map((o) => orderToLive(o, user));
    save(state);
    return {
      items,
      total: all.length,
      nextPage: all.length > from + PAGE_SIZE ? page + 1 : null,
    };
  },

  async createPhotos(body: CreatePhotos): Promise<CreatedPhotos> {
    const prompt = body.prompt.trim();
    if (!prompt) fail({ code: "validation", message: "Опишите кадр." });
    if (isBlockedPrompt(prompt)) fail({ code: "blocked_prompt", message: BLOCKED_PROMPT });

    const state = load();
    const user = requireUser(state);
    const [width, height] = PHOTO_SIZE[body.ratio];
    const references = (body.referenceIds ?? [])
      .map((id) => state.files.find((f) => f.id === id && f.userId === user.id)?.url)
      .filter((u): u is string => Boolean(u));

    const items: LivePhoto[] = [];
    for (let i = 0; i < body.count; i++) {
      if (user.credits < PHOTO_PRICE) {
        if (!items.length) fail({ code: "not_enough_credits", message: "Не хватает кредитов." });
        save(state);
        return {
          items,
          error: { code: "not_enough_credits", message: "Не хватает кредитов на все варианты." },
        };
      }
      user.credits -= PHOTO_PRICE;
      const id = state.nextOrderId++;
      const order: MockOrder = {
        id,
        userId: user.id,
        prompt,
        width,
        height,
        createdAt: Date.now() + i,
        settled: false,
        refunded: false,
        viewed: false,
        pictureKey: pickPictureKey(prompt, id + i),
        references,
      };
      state.orders.unshift(order);
      items.push(orderToLive(order, user));
    }
    save(state);
    return { items };
  },

  async deletePhoto(id: number): Promise<void> {
    const state = load();
    const user = requireUser(state);
    const idx = state.orders.findIndex((o) => o.id === id && o.userId === user.id);
    if (idx >= 0) {
      state.orders.splice(idx, 1);
      save(state);
    }
  },

  async markPhotoViewed(id: number): Promise<void> {
    const state = load();
    const user = requireUser(state);
    const order = state.orders.find((o) => o.id === id && o.userId === user.id);
    if (order) {
      order.viewed = true;
      save(state);
    }
  },

  photoUrl(id: number): string {
    const state = load();
    const order = state.orders.find((o) => o.id === id);
    return order ? assetUrl(`/demo/${order.pictureKey}.webp`) : assetUrl("/demo/cafe.webp");
  },

  async files(): Promise<ClientFiles> {
    const state = load();
    const user = requireUser(state);
    const items = state.files
      .filter((f) => f.userId === user.id)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(fileToDto);
    return { keepDays: 30, items };
  },

  async uploadFile(file: File): Promise<{ file: ClientFileItem }> {
    const state = load();
    const user = requireUser(state);
    const dataUrl = await readDataUrl(file);
    const id = state.nextFileId++;
    const item: MockFile = {
      id,
      userId: user.id,
      url: dataUrl,
      previewUrl: dataUrl,
      origin: "source",
      favorite: false,
      width: null,
      height: null,
      createdAt: Date.now(),
    };
    state.files.unshift(item);
    save(state);
    return { file: fileToDto(item) };
  },

  async deleteFile(id: number): Promise<void> {
    const state = load();
    const user = requireUser(state);
    const idx = state.files.findIndex((f) => f.id === id && f.userId === user.id);
    if (idx >= 0) {
      state.files.splice(idx, 1);
      save(state);
    }
  },

  async toggleFileFavorite(id: number, favorite: boolean): Promise<{ file: ClientFileItem | null }> {
    const state = load();
    const user = requireUser(state);
    const file = state.files.find((f) => f.id === id && f.userId === user.id);
    if (!file) return { file: null };
    file.favorite = favorite;
    save(state);
    return { file: fileToDto(file) };
  },
};
