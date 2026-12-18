import { expect, test } from "@playwright/test";
import { balance, isPhone, mode, screen, signIn, watchErrors } from "./helpers";

const MOCK = "http://127.0.0.1:4011";

test("неверный пароль объясняется, верный открывает студию", async ({ page }) => {
  await signIn(page, "wrong-one");
  await expect(page.getByRole("alert").first()).toContainText("не подошли");
  await signIn(page);
  await expect(page.getByRole("button", { name: "Аккаунт" })).toBeVisible();
  await expect(page.locator(".strip")).toHaveCount(0);
  const cookies = await page.context().cookies();
  expect(cookies.filter((c) => c.name.startsWith("kadro_")).every((c) => c.httpOnly)).toBe(true);
});

test("настоящее фото: заказ, готовность, скачивание, удаление", async ({ page }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await expect.poll(() => balance(page)).toBeGreaterThan(3);
  const before = await balance(page);

  if (isPhone(page)) await page.locator(".pbtn").click();
  await page.locator(".params").getByText("2", { exact: true }).click();
  if (isPhone(page)) await page.getByRole("button", { name: "Готово", exact: true }).click();
  await page.locator("#prompt").fill("Маяк в тумане, рассвет");
  await page.locator(".panel .create").click();
  await expect.poll(() => balance(page)).toBe(before - 4);
  await expect(page.getByText("Готово: 2 кадра")).toBeVisible({ timeout: 20_000 });

  await screen(page, "Результаты");
  const file = page.waitForEvent("download");
  await page.locator(".acts").getByRole("button", { name: "Скачать" }).click();
  expect((await file).suggestedFilename()).toMatch(/^kadro-/);

  const cards = page.locator(".feed .card");
  const count = await cards.count();
  await page.getByRole("button", { name: "Удалить", exact: true }).click();
  await page.getByRole("button", { name: "Удалить навсегда?" }).click();
  await expect(cards).toHaveCount(count - 1);
  expect(errors).toEqual([]);
});

test("не хватило кредитов и неудачная генерация", async ({ page }) => {
  await signIn(page);
  const prompt = page.locator("#prompt");
  await prompt.fill("пусто");
  await page.locator(".panel .create").click();
  await expect(page.getByText(/Не хватает кредитов/)).toBeVisible();

  if (isPhone(page)) await page.locator(".pbtn").click();
  await page.locator(".params").getByText("1", { exact: true }).click();
  if (isPhone(page)) await page.getByRole("button", { name: "Готово", exact: true }).click();
  await prompt.fill("ошибка");
  await page.locator(".panel .create").click();
  await expect(page.locator(".frame .fstate")).toContainText("Не вышло", { timeout: 20_000 });
});

test("отказ стенда: заказ без снимка объясняется по-русски", async ({ page }) => {
  await signIn(page);
  await expect.poll(() => balance(page)).toBeGreaterThanOrEqual(8);
  const before = await balance(page);
  await page.locator("#prompt").fill("стенд");
  await page.locator(".panel .create").click();
  await expect(page.locator("#prompt-error")).toContainText("Фото по тексту пока недоступно");
  expect(await balance(page)).toBe(before);
});

test("остальные режимы честно помечены как пример", async ({ page }) => {
  await signIn(page);
  await mode(page, "Видео");
  await expect(page.locator(".demo-note")).toContainText("ещё не подключён");
  await expect.poll(() => balance(page)).toBeGreaterThanOrEqual(0);
  const before = await balance(page);
  await page.locator("#prompt").fill("Трамвай едет в гору");
  await page.locator(".panel .create").click();
  await expect(page.getByText("Готово: видео")).toBeVisible();
  expect(await balance(page)).toBe(before);
  await expect(page.locator(".feed .badge", { hasText: "Пример" })).toBeVisible();
});

test("библиотека догружает страницы", async ({ page }) => {
  await signIn(page);
  await screen(page, "Библиотека");
  const rows = page.locator(".lib-list .lr");
  await expect(rows).toHaveCount(10);
  await page.getByRole("button", { name: "Показать ещё" }).click();
  await expect.poll(() => rows.count()).toBeGreaterThan(10);
});

test("просроченный доступ обновляется сам, негодный ведёт на вход", async ({ page, request }) => {
  await signIn(page);
  await expect(page.getByRole("button", { name: "Аккаунт" })).toBeVisible();
  await request.post(`${MOCK}/mock/expire`);
  // Аккаунт и список фото замечают просрочку одновременно, а refresh у заглушки одноразовый.
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect.poll(() => balance(page)).toBeGreaterThanOrEqual(0);
  await expect(page).toHaveURL("/");
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "Аккаунт" })).toBeVisible();

  await page.context().addCookies([
    { name: "kadro_at", value: "bad", domain: "localhost", path: "/" },
    { name: "kadro_rt", value: "bad", domain: "localhost", path: "/" },
  ]);
  await page.reload();
  await expect(page).toHaveURL(/\/login\?expired=1/);
  await expect(page.getByText("вход закончился")).toBeVisible();
});

test("выход возвращает в демо", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Аккаунт" }).click();
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page.locator(".strip")).toContainText("Демо");
});

test("регистрация и восстановление пароля", async ({ page }, info) => {
  // Заглушка помнит аккаунты весь прогон: у каждого проекта своя почта.
  const email = `new-${info.project.name}@kadro.test`;
  await page.goto("/register");
  await page.getByLabel("Почта").fill(email);
  await page.getByLabel("Придумайте пароль").fill("123");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await expect(page.locator("#password-error")).toHaveText("Не короче 8 символов.");
  await page.getByLabel("Придумайте пароль").fill("kadro-new-pass");
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  // Как на стенде: подтверждать почту не нужно, регистрация сразу входит.
  await expect(page.getByRole("button", { name: "Аккаунт" })).toBeVisible();
  await page.getByRole("button", { name: "Аккаунт" }).click();
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page.locator(".strip")).toContainText("Демо");
  await signIn(page, "kadro-new-pass", email);
  await expect(page.getByRole("button", { name: "Аккаунт" })).toBeVisible();

  await page.goto("/recover");
  await page.getByLabel("Почта").fill(email);
  await page.getByRole("button", { name: "Прислать ссылку" }).click();
  await expect(page.getByRole("status")).toContainText("придёт ссылка");
});
