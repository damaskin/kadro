import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const MOCK = 4011;

/** Прогоняет собранное приложение против локальной заглушки бэкенда. Стенд не участвует. */
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Установленный Chrome, чтобы не качать отдельный браузер.
    channel: "chrome",
    locale: "ru-RU",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    {
      name: "phone",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
    },
  ],
  webServer: [
    {
      command: "node mock/server.mjs",
      port: MOCK,
      env: { MOCK_PORT: String(MOCK), MOCK_STEP_MS: "700" },
    },
    {
      command: `pnpm start -p ${PORT}`,
      port: PORT,
      env: { KADRO_API_URL: `http://127.0.0.1:${MOCK}/`, KADRO_MOCK: "1" },
    },
  ],
});
