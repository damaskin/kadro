/**
 * Статическая сборка для GitHub Pages (`output: "export"`).
 * Временно убирает серверные обработчики `src/app/api` (в статике весь API
 * обрабатывается в браузере через `src/lib/api/browser-mock.ts`) и возвращает
 * их на место сразу после сборки.
 */
import { execSync } from "node:child_process";
import { existsSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const stashDir = path.join(root, ".api-stash-for-pages");
const nextDir = path.join(root, ".next");
const outDir = path.join(root, "out");

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/kadro";

let stashed = false;
try {
  if (existsSync(stashDir)) {
    throw new Error(`Найдена временная папка ${stashDir}. Удалите или восстановите src/app/api вручную.`);
  }
  if (existsSync(apiDir)) {
    renameSync(apiDir, stashDir);
    stashed = true;
  }
  // Очищаем кеш типов .next от прежних серверных маршрутов, чтобы tsc при статической сборке не ругался.
  rmSync(nextDir, { recursive: true, force: true });
  rmSync(outDir, { recursive: true, force: true });

  execSync("pnpm exec next build", {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_STATIC_EXPORT: "1",
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  });

  writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
  console.log(`\nГотово: статическая сборка для GitHub Pages в ${outDir} (basePath="${basePath}")`);
} finally {
  if (stashed && existsSync(stashDir)) {
    renameSync(stashDir, apiDir);
  }
}
