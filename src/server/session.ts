import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { BackendRefusal, callBackend, toProblem } from "./backend";
import { isMockMode, mockService } from "./mock/store";
import { Problem } from "./problem";

/**
 * Токены живут в HttpOnly-куках нашего домена: скрипты страницы их не видят.
 */
const ACCESS = "kadro_at";
const REFRESH = "kadro_rt";
const WEEK = 7 * 24 * 60 * 60;

const Tokens = z.object({ access: z.string().min(1), refresh: z.string().min(1).optional() });

async function store(tokens: z.infer<typeof Tokens>, secure: boolean) {
  const jar = await cookies();
  const options = { httpOnly: true, sameSite: "lax", secure, path: "/" } as const;
  jar.set(ACCESS, tokens.access, { ...options, maxAge: WEEK });
  if (tokens.refresh) jar.set(REFRESH, tokens.refresh, { ...options, maxAge: 4 * WEEK });
}

const isHttps = (request: Request) =>
  (request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol).startsWith("https");

export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  return jar.has(ACCESS) || jar.has(REFRESH);
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(ACCESS);
  jar.delete(REFRESH);
}

/** Сохраняет токены в HttpOnly-куках (например, сразу после регистрации). */
export async function startSession(request: Request, data: unknown): Promise<boolean> {
  const tokens = Tokens.safeParse(data);
  if (tokens.success) await store(tokens.data, isHttps(request));
  return tokens.success;
}

export async function signIn(request: Request, email: string, password: string) {
  if (isMockMode()) {
    await store(mockService.signIn(email, password), isHttps(request));
    return;
  }
  try {
    const data = await callBackend("api/jwt/create/", { method: "POST", body: { email, password } });
    await store(Tokens.parse(data), isHttps(request));
  } catch (e) {
    if (e instanceof BackendRefusal && (e.status === 401 || e.status === 400)) {
      throw new Problem("bad_credentials", "Почта или пароль не подошли.");
    }
    if (e instanceof BackendRefusal) throw toProblem(e);
    throw e;
  }
}

export async function signOut() {
  const token = (await cookies()).get(ACCESS)?.value;
  await clearSession();
  if (!token) return;
  if (isMockMode()) {
    mockService.signOut(token);
    return;
  }
  await callBackend("api/logout/", { method: "POST", body: {}, token, timeoutMs: 5_000 }).catch(
    () => undefined,
  );
}

const renewals = new Map<string, Promise<z.infer<typeof Tokens>>>();
const LATECOMERS_MS = 10_000;

function renewOnce(refresh: string) {
  const running = renewals.get(refresh);
  if (running) return running;
  const started = callBackend("api/jwt/refresh/", { method: "POST", body: { refresh } }).then((data) =>
    Tokens.parse(data),
  );
  renewals.set(refresh, started);
  const forget = () => renewals.delete(refresh);
  started.then(() => setTimeout(forget, LATECOMERS_MS).unref(), forget);
  return started;
}

async function renew(request: Request): Promise<string | null> {
  const refresh = (await cookies()).get(REFRESH)?.value;
  if (!refresh) return null;
  if (isMockMode()) {
    const tokens = mockService.refresh(refresh);
    if (!tokens) return null;
    await store(tokens, isHttps(request));
    return tokens.access;
  }
  try {
    const tokens = await renewOnce(refresh);
    await store(tokens, isHttps(request));
    return tokens.access;
  } catch (e) {
    if (e instanceof Problem) throw e;
    return null;
  }
}

/** Выполняет вызовы от имени пользователя и один раз обновляет просроченный токен. */
export async function asUser<T>(request: Request, run: (token: string) => Promise<T>): Promise<T> {
  const expired = async () => {
    await clearSession();
    return new Problem("unauthorized", "Сессия закончилась. Войдите ещё раз.");
  };
  let token = (await cookies()).get(ACCESS)?.value ?? (await renew(request));
  if (!token) throw await expired();
  try {
    return await run(token);
  } catch (e) {
    if (isMockMode() && e instanceof Problem && e.body.code === "unauthorized") {
      // Попробуем обновить mock-токен, если сессия пережила перезагрузку.
    } else if (e instanceof BackendRefusal) {
      if (e.status !== 401) throw toProblem(e);
    } else {
      throw e;
    }
  }
  token = await renew(request);
  if (!token) throw await expired();
  try {
    return await run(token);
  } catch (e) {
    if (e instanceof BackendRefusal && e.status === 401) throw await expired();
    if (isMockMode() && e instanceof Problem && e.body.code === "unauthorized") throw await expired();
    throw e instanceof BackendRefusal ? toProblem(e) : e;
  }
}
