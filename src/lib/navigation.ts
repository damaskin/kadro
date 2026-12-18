export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

/** Добавляет basePath (например /kadro на GitHub Pages) к локальным путям. */
export function assetUrl(path: string): string {
  if (!path.startsWith("/")) return path;
  if (BASE_PATH && (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`))) return path;
  return `${BASE_PATH}${path}`;
}

/**
 * Переход с полной загрузкой страницы. Нужен при смене сессии: хранилище студии должно
 * начаться заново, а не унаследовать работы гостя или прежнего аккаунта.
 */
export function reloadAt(path: string) {
  window.location.assign(assetUrl(path));
}
