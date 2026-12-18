/** Dev-сервер вместе с заглушкой бэкенда: `pnpm dev:mock`. */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { MOCK_EMAIL, MOCK_PASSWORD } from "./account.mjs";
import { createMock } from "./server.mjs";

const MOCK_PORT = 4010;
createMock(MOCK_PORT);
console.log(`Вход на заглушке: ${MOCK_EMAIL} / ${MOCK_PASSWORD}`);

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const child = spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, KADRO_API_URL: `http://127.0.0.1:${MOCK_PORT}/` },
});
child.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
