import type { ApiProblem, ProblemCode } from "@/lib/api/contract";

const STATUS: Record<ProblemCode, number> = {
  not_configured: 503,
  unreachable: 502,
  unauthorized: 401,
  bad_credentials: 401,
  not_enough_credits: 402,
  blocked_prompt: 422,
  needs_picture: 422,
  validation: 400,
  too_many: 429,
  not_found: 404,
  unknown: 502,
};

export class Problem extends Error {
  readonly body: ApiProblem;
  constructor(code: ProblemCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "Problem";
    this.body = fields ? { code, message, fields } : { code, message };
  }
}

export const problemResponse = (p: Problem) =>
  Response.json({ error: p.body }, { status: STATUS[p.body.code] });

/** Оборачивает обработчик маршрута: любая ошибка превращается в понятный ответ. */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      if (e instanceof Problem) return problemResponse(e);
      // Next прерывает предварительный рендер исключениями — их глотать нельзя.
      if (e && typeof e === "object" && "digest" in e) throw e;
      console.error("[api]", e);
      return problemResponse(new Problem("unknown", "Что-то сломалось на сервере. Попробуйте ещё раз."));
    }
  };
}
