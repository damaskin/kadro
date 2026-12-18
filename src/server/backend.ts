import "server-only";
import { Problem } from "./problem";

/** Адрес бэкенда со слешем на конце; null — адрес не задан, вход не заработает. */
export function backendUrl(): string | null {
  const raw = process.env.KADRO_API_URL?.trim();
  return raw ? raw.replace(/\/*$/, "/") : null;
}

export class BackendRefusal extends Error {
  readonly status: number;
  readonly data: unknown;
  /** «POST api/flux2-orders/ → 400: {…}» — для разработчиков бэкенда. */
  readonly said: string;
  constructor(status: number, data: unknown, request = "", text = "") {
    super(`backend ${status}`);
    this.name = "BackendRefusal";
    this.status = status;
    this.data = data;
    const body = (data === null ? text : JSON.stringify(data)).replace(/\s+/g, " ").trim();
    this.said = `${request} → ${status}${body ? `: ${body.slice(0, 400)}` : ""}`.trim();
  }
}

interface CallInit {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  timeoutMs?: number;
}

export async function callBackend(path: string, init: CallInit = {}): Promise<unknown> {
  const base = backendUrl();
  if (!base) throw new Problem("not_configured", "Не задан адрес API: впишите KADRO_API_URL в .env.local.");
  const request = `${init.method ?? "GET"} ${path}`;
  const isForm = init.body instanceof FormData;
  const headers: Record<string, string> = { Accept: "application/json", "Accept-Language": "ru" };
  if (init.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;

  let res: Response;
  try {
    res = await fetch(base + path, {
      method: init.method ?? "GET",
      headers,
      body:
        init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(init.timeoutMs ?? 20_000),
    });
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.error("[backend] нет ответа:", request, reason);
    throw new Problem(
      "unreachable",
      "Бэкенд не отвечает. Попробуйте через минуту.",
      undefined,
      `${request} → нет ответа (${reason})`,
    );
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
  if (!res.ok) throw new BackendRefusal(res.status, data, request, text);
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

/** Отказ бэкенда → понятная ошибка; его ответ как есть остаётся в `backend`. */
export function toProblem(e: BackendRefusal): Problem {
  const { detail, fields } = refusalTexts(e.data);
  const all = [detail, ...Object.values(fields)].filter(Boolean).join(" ");
  const said = e.said;
  if (e.status === 402 || /недостаточно|not enough|insufficient/i.test(all)) {
    return new Problem("not_enough_credits", "Не хватает кредитов.", undefined, said);
  }
  if (e.status === 401)
    return new Problem("unauthorized", "Сессия закончилась. Войдите ещё раз.", undefined, said);
  if (e.status === 404) return new Problem("not_found", "Не нашли: возможно, уже удалено.", undefined, said);
  if (e.status === 429)
    return new Problem("too_many", "Слишком много запросов. Подождите минуту.", undefined, said);
  if (e.status === 400 && fields.references) {
    if (/not found/i.test(fields.references)) {
      return new Problem(
        "needs_picture",
        "Выбранный референс не найден на сервере. Загрузите снимок заново или выберите другой.",
        undefined,
        said,
      );
    }
    return new Problem(
      "needs_picture",
      "Для создания фото нужен загруженный референс: выберите снимок в блоке «Референсы» выше.",
      undefined,
      said,
    );
  }
  if (e.status === 400) {
    const first = detail ?? Object.values(fields)[0];
    return new Problem("validation", first ?? "Бэкенд не принял данные.", fields, said);
  }
  console.error("[backend] отказ", said);
  return new Problem("unknown", `Бэкенд ответил ошибкой ${e.status}.`, undefined, said);
}
