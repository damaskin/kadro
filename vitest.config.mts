import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Метка «только сервер» в тестах не нужна.
      "server-only": path("./tests/empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.ts"] },
});
