/**
 * Приложение вместе с заглушкой бэкенда: `pnpm dev:mock` — dev-сервер,
 * `pnpm start:mock` — собранное приложение (сначала `pnpm build`), для показа через туннель.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { MOCK_EMAIL, MOCK_PASSWORD } from "./account.mjs";
import { createMock } from "./server.mjs";

const MOCK_PORT = 4010;
createMock(MOCK_PORT);
console.log(`Вход на заглушке: ${MOCK_EMAIL} / ${MOCK_PASSWORD}`);

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const args = process.argv.slice(2);
const mode = args[0] === "--start" ? (args.shift(), "start") : "dev";
const child = spawn(process.execPath, [next, mode, ...args], {
  stdio: "inherit",
  env: { ...process.env, KADRO_API_URL: `http://127.0.0.1:${MOCK_PORT}/`, KADRO_MOCK: "1" },
});
child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
