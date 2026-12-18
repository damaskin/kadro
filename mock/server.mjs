/**
 * Локальная заглушка бэкенда: ровно те эндпоинты, которые использует приложение.
 * Нужна для разработки без тестового стенда и для e2e. Данные — в памяти.
 *
 * Вход: demo@kadro.test / kadro-demo-1. Регистрация, как на стенде, сразу отдаёт токены, письма нет.
 * Баланс и лента у всех аккаунтов общие. Слова в промпте меняют сценарий:
 *   «ошибка»  — генерация не удастся;   «пусто» — не хватит кредитов;
 *   «стенд»   — отказ как на тестовом стенде: заказ без снимка не принимается.
 */
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MOCK_EMAIL, MOCK_PASSWORD } from "./account.mjs";

const PAGE_SIZE = 10;
const PRICE = 2;
const STEP_MS = Number(process.env.MOCK_STEP_MS ?? 2500);
const DEMO = fileURLToPath(new URL("../public/demo/", import.meta.url));
const PICTURES = ["cafe", "coffee", "catwin", "van", "santorini"];

export function createMock(port) {
  const origin = `http://127.0.0.1:${port}`;
  let nextId = 1;
  let balance = 24;
  let generation = 0;
  const orders = [];
  const users = [{ email: MOCK_EMAIL, password: MOCK_PASSWORD }];

  const addOrder = (prompt, width, height, createdAt, settled = false) => {
    const order = { id: nextId++, prompt, width, height, createdAt, settled, refunded: false };
    orders.unshift(order);
    return order;
  };
  for (let i = 14; i > 0; i--) {
    addOrder(
      `Архивный кадр ${i}, мягкий дневной свет`,
      1024,
      i % 3 ? 1280 : 1024,
      Date.now() - i * 26 * 3_600_000,
      true,
    );
  }

  const statusOf = (o) => {
    if (o.settled) return "completed";
    const step = Math.floor((Date.now() - o.createdAt) / STEP_MS);
    if (step < 1) return "pending";
    if (step < 2) return "generating";
    return /ошибка/i.test(o.prompt) ? "error_gen" : "completed";
  };

  const view = (o) => {
    const status = statusOf(o);
    if (status === "error_gen" && !o.refunded) {
      o.refunded = true;
      balance += PRICE;
    }
    return {
      id: o.id,
      status,
      prompt: o.prompt,
      width: o.width,
      height: o.height,
      result_image:
        status === "completed" ? `${origin}/media/${PICTURES[o.id % PICTURES.length]}.webp` : null,
      ftp_result_image: null,
      order_price: `${PRICE}.00`,
      created_at: new Date(o.createdAt).toISOString(),
    };
  };

  // Refresh одноразовый — самый строгий вариант поведения настоящего бэкенда.
  const refreshes = new Map();
  const tokens = (user) => {
    const refresh = `refresh-${refreshes.size}-${Math.random().toString(36).slice(2)}`;
    refreshes.set(refresh, user);
    return { access: `access-${generation}-${users.indexOf(user)}`, refresh };
  };
  const userOf = (authorization) => {
    const token = /^Bearer access-(\d+)-(\d+)$/.exec(authorization ?? "");
    return token && Number(token[1]) === generation ? users[Number(token[2])] : undefined;
  };

  const routes = [
    [
      "POST",
      /^\/api\/jwt\/create\/$/,
      ({ body }) => {
        const user = users.find((u) => u.email === body.email && u.password === body.password);
        return user
          ? [200, tokens(user)]
          : [401, { detail: "No active account found with the given credentials" }];
      },
    ],
    [
      "POST",
      /^\/api\/jwt\/refresh\/$/,
      ({ body }) => {
        const user = refreshes.get(body.refresh);
        if (!user) return [401, {}];
        refreshes.delete(body.refresh);
        return [200, tokens(user)];
      },
    ],
    ["POST", /^\/api\/logout\/$/, () => [200, {}], true],
    [
      "POST",
      /^\/api\/users\/$/,
      ({ body }) => {
        if (users.some((u) => u.email === body.email)) {
          return [400, { email: ["user with this email already exists."] }];
        }
        const user = { email: body.email, password: body.password };
        users.push(user);
        return [201, { id: users.length, email: body.email, username: body.email, ...tokens(user) }];
      },
    ],
    ["POST", /^\/api\/users\/reset_password\/$/, () => [204]],
    [
      "GET",
      /^\/api\/users\/me\/$/,
      ({ user }) => [200, { id: users.indexOf(user) + 1, email: user.email }],
      true,
    ],
    ["GET", /^\/api\/balance\/$/, () => [200, { available_balance: `${balance}.00` }], true],
    ["GET", /^\/api\/costs\/$/, () => [200, { flux2_price: `${PRICE}.00` }], true],
    [
      "GET",
      /^\/api\/flux2-orders\/$/,
      ({ url }) => {
        const page = Number(url.searchParams.get("page") ?? 1);
        const from = (page - 1) * PAGE_SIZE;
        const more = orders.length > from + PAGE_SIZE;
        return [
          200,
          {
            count: orders.length,
            next: more ? `${origin}/api/flux2-orders/?page=${page + 1}` : null,
            previous: null,
            results: orders.slice(from, from + PAGE_SIZE).map(view),
          },
        ];
      },
      true,
    ],
    [
      "POST",
      /^\/api\/flux2-orders\/$/,
      ({ body }) => {
        if (/стенд/i.test(body.prompt)) {
          return [400, { references: ["Upload the file first, then create the order."] }];
        }
        if (/пусто/i.test(body.prompt) || balance < PRICE) return [400, { detail: "Недостаточно средств" }];
        for (const side of ["width", "height"]) {
          if (!(body[side] >= 600 && body[side] <= 1600)) return [400, { [side]: ["600–1600"] }];
        }
        balance -= PRICE;
        return [201, view(addOrder(body.prompt, body.width, body.height, Date.now()))];
      },
      true,
    ],
    [
      "GET",
      /^\/api\/flux2_orders\/(\d+)\/$/,
      ({ match }) => {
        const order = orders.find((o) => o.id === Number(match[1]));
        return order ? [200, view(order)] : [404, { detail: "Not found." }];
      },
      true,
    ],
    [
      "DELETE",
      /^\/api\/flux2_orders\/(\d+)\/$/,
      ({ match }) => {
        const index = orders.findIndex((o) => o.id === Number(match[1]));
        if (index < 0) return [404, { detail: "Not found." }];
        orders.splice(index, 1);
        return [204];
      },
      true,
    ],
    // Служебное для тестов: выданные токены перестают действовать.
    ["POST", /^\/mock\/expire$/, () => [200, { generation: ++generation }]],
  ];

  return createServer(async (req, res) => {
    const url = new URL(req.url, origin);
    const media = /^\/media\/([a-z]+)\.webp$/.exec(url.pathname);
    if (media && existsSync(join(DEMO, `${media[1]}.webp`))) {
      res.writeHead(200, { "Content-Type": "image/webp" });
      createReadStream(join(DEMO, `${media[1]}.webp`)).pipe(res);
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const send = (status, data) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(data === undefined ? undefined : JSON.stringify(data));
    };
    for (const [method, pattern, handler, needsToken] of routes) {
      const match = pattern.exec(url.pathname);
      if (req.method !== method || !match) continue;
      const user = userOf(req.headers.authorization);
      if (needsToken && !user) return send(401, { detail: "Given token not valid for any token type" });
      return send(...handler({ url, match, user, body: raw ? JSON.parse(raw) : {} }));
    }
    send(404, { detail: "Not found." });
  }).listen(port, "127.0.0.1");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.MOCK_PORT ?? 4010);
  createMock(port);
  console.log(`Заглушка бэкенда: http://127.0.0.1:${port}/, вход ${MOCK_EMAIL} / ${MOCK_PASSWORD}`);
}
