import "server-only";
import { Problem } from "./problem";

/** Адрес бэкенда со слешем на конце; null — приложение работает в демо-режиме. */
export function backendUrl(): string | null {
  const raw = process.env.KADRO_API_URL?.trim();
  return raw ? raw.replace(/\/*$/, "/") : null;
}

export class BackendRefusal extends Error {
  readonly status: number;
  readonly data: unknown;
  constructor(status: number, data: unknown) {
    super(`backend ${status}`);
    this.name = "BackendRefusal";
    this.status = status;
    this.data = data;
  }
}

interface CallInit {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  token?: string;
  timeoutMs?: number;
}

export async function callBackend(path: string, init: CallInit = {}): Promise<unknown> {
  const base = backendUrl();
  if (!base) throw new Problem("not_configured", "Вход пока не подключён: не задан адрес бэкенда.");
  const headers: Record<string, string> = { Accept: "application/json", "Accept-Language": "ru" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

  let res: Response;
  try {
    res = await fetch(base + path, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    });
  } catch (e) {
    console.error("[backend] нет ответа:", path, e instanceof Error ? e.message : e);
    throw new Problem("unreachable", "Сервер генерации не отвечает. Попробуйте через минуту.");
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) throw new BackendRefusal(res.status, data);
  return data;
}

/** Тексты из ответа DRF: {"detail": "…"}, {"email": ["…"]}, {"non_field_errors": ["…"]}. */
export function refusalTexts(data: unknown): { detail: string | null; fields: Record<string, string> } {
  const fields: Record<string, string> = {};
  let detail: string | null = null;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    for (const [key, value] of Object.entries(data)) {
      const text = Array.isArray(value) ? value.find((v) => typeof v === "string") : value;
      if (typeof text !== "string") continue;
      if (["detail", "error", "message", "non_field_errors"].includes(key)) detail ??= text;
      else fields[key] = text;
    }
  }
  return { detail, fields };
}

export function toProblem(e: BackendRefusal): Problem {
  const { detail, fields } = refusalTexts(e.data);
  const all = [detail, ...Object.values(fields)].filter(Boolean).join(" ");
  if (e.status === 402 || /недостаточно|not enough|insufficient/i.test(all)) {
    return new Problem("not_enough_credits", "Не хватает кредитов. Пополните баланс и повторите.");
  }
  if (e.status === 401) return new Problem("unauthorized", "Сессия закончилась. Войдите ещё раз.");
  if (e.status === 404) return new Problem("not_found", "Не нашли: возможно, уже удалено.");
  if (e.status === 429) return new Problem("too_many", "Слишком много запросов. Подождите минуту.");
  if (e.status === 400 && fields.references) {
    // Стенд на 16.12.2026 не берёт заказ фото без загруженного снимка (docs/BACKEND.md).
    return new Problem(
      "needs_picture",
      "Фото по тексту пока недоступно: сервер принимает заказы только со снимком. Кредиты не списаны.",
    );
  }
  if (e.status === 400) {
    const first = detail ?? Object.values(fields)[0];
    return new Problem("validation", first ?? "Сервер не принял данные. Проверьте поля.", fields);
  }
  console.error("[backend] отказ", e.status, e.data);
  return new Problem("unknown", "Сервер генерации ответил ошибкой. Попробуйте ещё раз.");
}
