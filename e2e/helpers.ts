import { expect, type Page } from "@playwright/test";
import { MOCK_EMAIL, MOCK_PASSWORD } from "../mock/account.mjs";

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

/** Собирает ошибки страницы; проверяем в конце каждого сценария. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

export async function openStudio(page: Page) {
  await page.goto("/");
  await expect(page.locator(".panel .create")).toBeVisible();
}

export async function mode(page: Page, label: string) {
  if (isPhone(page)) await screen(page, "Создать");
  const nav = isPhone(page) ? page.locator(".segbar") : page.locator(".rail");
  await nav.getByRole("button", { name: label, exact: true }).click();
}

export async function screen(page: Page, label: "Создать" | "Результаты" | "Библиотека") {
  if (isPhone(page)) await page.locator(".bnav").getByRole("button", { name: label }).click();
}

export async function signIn(page: Page, password = MOCK_PASSWORD, email = MOCK_EMAIL) {
  await page.goto("/login");
  await page.getByLabel("Почта").fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Войти" }).click();
}

export const balance = async (page: Page) =>
  Number(await page.locator(".bal-n > span[aria-hidden]").first().innerText());

export async function noSideScroll(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra).toBeLessThanOrEqual(0);
}
