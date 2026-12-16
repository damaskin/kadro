import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { balance, isPhone, mode, noSideScroll, openStudio, screen, watchErrors } from "./helpers";

test("фото: сцена, бесплатная генерация, потом списание", async ({ page }) => {
  const errors = watchErrors(page);
  await openStudio(page);
  const create = page.locator(".panel .create");

  await create.click();
  await expect(page.locator("#prompt-error")).toContainText("Опишите кадр");

  await page.getByRole("button", { name: "Использовать: Кот у витрины" }).click();
  await expect(page.locator("#prompt")).toHaveValue(/Рыжий кот/);
  await expect(page.locator("#prompt-error")).toHaveCount(0);

  await create.click();
  await expect(page.getByText("Готово: 4 кадра")).toBeVisible();
  expect(await balance(page)).toBe(240);

  await screen(page, "Создать");
  await create.click();
  await expect.poll(() => balance(page)).toBe(228);
  await screen(page, "Библиотека");
  await expect(page.locator("#library .aux").first()).toHaveText("20 работ");
  expect(errors).toEqual([]);
});

test("откровенный промпт не уходит в работу", async ({ page }) => {
  await openStudio(page);
  await page.locator("#prompt").fill("обнажённая девушка у окна");
  await page.locator(".panel .create").click();
  await expect(page.locator("#prompt-error")).toContainText("запрещены");
  expect(await balance(page)).toBe(240);
});

test("персонаж через @: клавиатура и мышь", async ({ page }) => {
  await openStudio(page);
  const prompt = page.locator("#prompt");
  await prompt.pressSequentially("Портрет @в");
  await expect(page.locator(".mpop").getByRole("option")).toHaveCount(1);
  await prompt.press("Enter");
  await expect(prompt).toHaveValue("Портрет @вера ");
  await page.locator(".pf-bar").getByRole("button", { name: "Персонаж" }).click();
  await page.locator(".mpop").getByRole("option", { name: /лёша/ }).click();
  await expect(prompt).toHaveValue("Портрет @вера @лёша ");
  await expect(page.locator(".pf-back mark")).toHaveCount(2);
});

test("замена лица: только согласие, метка на результате", async ({ page }) => {
  await openStudio(page);
  await mode(page, "Замена лица");
  await expect(page.getByRole("radio", { name: /Борис/ })).toHaveCount(0);
  await page.locator(".panel .create").click();
  await expect(page.getByRole("status").filter({ hasText: "Добавьте фото или видео" })).toBeVisible();

  await page.locator(".slotw input[type=file]").setInputFiles("public/demo/cafe.webp");
  await expect(page.locator(".slot-fill")).toContainText("cafe.webp");
  await page.locator(".face", { hasText: "Вера" }).click();
  await page.locator(".panel .create").click();
  await expect(page.getByText("Готово: замена лица")).toBeVisible();
  await expect(page.locator(".frame .ai")).toHaveText("Создано ИИ");
});

test("сериал: сборка, правка одной сцены, следующая серия", async ({ page }) => {
  const errors = watchErrors(page);
  await openStudio(page);
  await mode(page, "Мини-сериал");
  const create = page.locator(".panel .create");
  await expect(create).toContainText("Собрать серию");
  await create.click();
  await expect(page.getByText(/Серия 1 готова/)).toBeVisible({ timeout: 25_000 });
  await page.getByRole("button", { name: "Смотреть", exact: true }).first().click();
  await expect(page.locator(".pb-t")).not.toHaveText(/^0:00/);
  await page.getByRole("button", { name: "Пауза" }).click();

  await screen(page, "Создать");
  await expect(create).toContainText("Следующая серия");
  await page.getByRole("button", { name: "Править сцену 2" }).click();
  await page.getByLabel("Текст сцены 2").fill("Лодка на озере");
  await page.getByRole("button", { name: "Готово", exact: true }).click();
  await expect(create).toContainText("Пересобрать серию");
  await page.getByRole("button", { name: /Переснять только сцену 2/ }).click();
  await expect(page.getByText("Сцена 2 переснята, серия обновлена")).toBeVisible();

  await create.click();
  await expect(page.locator(".sb-h .aux")).toContainText("Серия 2");
  expect(errors).toEqual([]);
});

test("черновик промпта переживает перезагрузку", async ({ page }) => {
  await openStudio(page);
  await page.locator("#prompt").fill("Маяк в тумане");
  await page.reload();
  await expect(page.locator("#prompt")).toHaveValue("Маяк в тумане");
});

test("параметры и разделы на телефоне", async ({ page }) => {
  test.skip(!isPhone(page), "только телефон");
  await openStudio(page);
  await page.locator(".pbtn").click();
  const sheet = page.getByRole("dialog", { name: "Параметры" });
  await sheet.getByText("16:9").click();
  await sheet.getByText("2", { exact: true }).click();

  // Смахивание листа вниз закрывает его.
  const grab = (await sheet.locator(".sheet-grab").boundingBox())!;
  const x = grab.x + grab.width / 2;
  await page.mouse.move(x, grab.y + 8);
  await page.mouse.down();
  await page.mouse.move(x, grab.y + 320, { steps: 8 });
  await page.mouse.up();
  await expect(sheet).toBeHidden();
  await expect(page.locator(".psum small")).toContainText("16:9, 2 шт.");
});

test("ничего не вылезает за край, доступность без грубых ошибок", async ({ page }) => {
  await openStudio(page);
  for (const label of ["Фото", "Видео", "Замена лица", "Мини-сериал"]) {
    await mode(page, label);
    for (const part of ["Создать", "Результаты", "Библиотека"] as const) {
      await screen(page, part);
      await noSideScroll(page);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
      const found = violations.map((v) => `${label}/${part}: ${v.id} — ${v.nodes[0].target.join(" ")}`);
      expect.soft(found).toEqual([]);
      if (!isPhone(page)) break;
    }
  }
});
