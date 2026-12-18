/**
 * Проверка связи с тестовым стендом через наше приложение: вход, аккаунт, список фото.
 * Только чтение — заказов, регистраций и писем не создаёт. Секреты не печатает.
 *
 *   pnpm dev            (в .env.local задан KADRO_API_URL)
 *   pnpm smoke:stand
 */
import { readFileSync } from "node:fs";

const app = process.env.APP_URL ?? "http://localhost:3000";
const secretsPath = process.env.KADRO_STAND_SECRETS ?? "D:/MyWorks/_secrets/kadro/backend-test.json";
const { login, password } = JSON.parse(readFileSync(secretsPath, "utf8"));

let cookie = "";
async function call(path, init = {}) {
  const started = Date.now();
  const res = await fetch(app + path, {
    ...init,
    headers: { Origin: app, "Content-Type": "application/json", Cookie: cookie },
  });
  const fresh = res.headers.getSetCookie();
  if (fresh.length) cookie = fresh.map((c) => c.split(";")[0]).join("; ");
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  return {
    status: res.status,
    body,
    flags: fresh.map((c) => c.replace(/=[^;]*/, "=…")),
    ms: Date.now() - started,
  };
}

const checks = [];
const check = (name, ok, detail) => {
  checks.push(ok);
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const anonymous = await call("/api/account");
check("без входа аккаунт закрыт", anonymous.status === 401);

const wrong = await call("/api/session", {
  method: "POST",
  body: JSON.stringify({ email: "nobody@kadro.test", password: "not-a-password" }),
});
check("чужая пара не подходит", wrong.status === 401, wrong.body?.error?.message);

const entered = await call("/api/session", {
  method: "POST",
  body: JSON.stringify({ email: login, password }),
});
check("вход", entered.status === 204, `${entered.ms} мс`);
check(
  "токены в HttpOnly-куках",
  entered.flags.length === 2 && entered.flags.every((f) => /HttpOnly/i.test(f)),
);

const account = await call("/api/account");
check(
  "аккаунт",
  account.status === 200 &&
    typeof account.body?.credits === "number" &&
    typeof account.body?.frozenCredits === "number",
  `пользователь ${account.body?.username ?? account.body?.email}, кредитов ${account.body?.credits} (заморожено ${account.body?.frozenCredits}), цена фото ${account.body?.photoPrice}, ${account.ms} мс`,
);

const photos = await call("/api/photos?page=1");
check(
  "список фото",
  photos.status === 200 && Array.isArray(photos.body?.items),
  `всего ${photos.body?.total}, ${photos.ms} мс`,
);

const files = await call("/api/files");
check(
  "файлы клиента",
  files.status === 200 && Array.isArray(files.body?.items),
  `файлов ${files.body?.items?.length}, хранение ${files.body?.keepDays} дн., ${files.ms} мс`,
);

process.exitCode = checks.every(Boolean) ? 0 : 1;
