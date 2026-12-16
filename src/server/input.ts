import { z } from "zod";
import { Problem } from "./problem";

/** Изменяющие запросы принимаем только со своих страниц. */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) {
    throw new Problem("validation", "Запрос пришёл с чужой страницы.");
  }
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return parsed.data;
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
  throw new Problem("validation", Object.values(fields)[0] ?? "Проверьте поля.", fields);
}

export const email = z.email("Похоже, в адресе опечатка.").max(254);
export const newPassword = z.string().min(8, "Не короче 8 символов.").max(128, "Слишком длинный пароль.");
